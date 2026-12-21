import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { isIP } from "node:net";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const port = Number(process.env.PORT || 3000);
const dataDir = path.resolve(process.env.DATA_DIR || "./data");
const projectDir = path.join(dataDir, "projects");
const buildDir = path.join(dataDir, "build");
const stateFile = path.join(dataDir, "platform.json");
const adminPassword = process.env.ADMIN_PASSWORD || "";
const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const secretsKeyText = process.env.SECRETS_KEY || "";
const appDomain = process.env.APP_DOMAIN || "";
const dashboardDomain = process.env.DASHBOARD_DOMAIN || "";
const traefikContainer = process.env.TRAEFIK_CONTAINER || "maxhosting-traefik";
const isProduction = process.env.NODE_ENV === "production";
const cookieName = "mh_session";
const cookieLifetimeMs = 12 * 60 * 60 * 1000;
const maxRequestBytes = 16 * 1024;
const maxLogChars = 24 * 1024;
const memoryLimit = process.env.CONTAINER_MEMORY || "512m";
const cpuLimit = process.env.CONTAINER_CPUS || "1";
const pidsLimit = process.env.CONTAINER_PIDS_LIMIT || "128";
const defaultPlans = [
  { id: "free", name: "Free", max_services: 3, monthly_builds: 20, storage_gb: 5, ram_mb: 512, cpu_cores: 0.5, max_concurrent_builds: 1, auto_sleep: true },
  { id: "builder", name: "Builder", max_services: 10, monthly_builds: 100, storage_gb: 25, ram_mb: 1024, cpu_cores: 1, max_concurrent_builds: 2, auto_sleep: false },
  { id: "pro", name: "Pro", max_services: 25, monthly_builds: 300, storage_gb: 100, ram_mb: 2048, cpu_cores: 2, max_concurrent_builds: 4, auto_sleep: false }
];
let users = [];
let sessions = [];
let plans = defaultPlans.map((plan) => ({ ...plan }));
let builds = [];
let auditLog = [];
let bandwidthUsage = {};
let accessLogSince = new Date(Date.now() - 60000).toISOString();
let accessLogSeen = [];
const loginAttempts = new Map();
const deploymentJobs = new Set();
let projects = [];
let secretsKey;
let projectWriteQueue = Promise.resolve();

const staticFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/script.js", ["script.js", "text/javascript; charset=utf-8"]]
]);

function assertConfiguration() {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid TCP port.");
  if (adminPassword.length < 16) throw new Error("Set ADMIN_PASSWORD to a password with at least 16 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) throw new Error("Set ADMIN_EMAIL to the owner account email address.");
  if (!/^[a-fA-F0-9]{64}$/.test(secretsKeyText)) throw new Error("Set SECRETS_KEY to 64 hexadecimal characters (32 random bytes).");
  for (const [name, value] of [["APP_DOMAIN", appDomain], ["DASHBOARD_DOMAIN", dashboardDomain]]) {
    if (!/^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/.test(value)) {
      throw new Error(`${name} must be a valid fully qualified domain name.`);
    }
  }
  if (dashboardDomain === appDomain || dashboardDomain.endsWith(`.${appDomain}`)) {
    throw new Error("DASHBOARD_DOMAIN must not be the app-domain root or one of its subdomains.");
  }
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(traefikContainer)) {
    throw new Error("TRAEFIK_CONTAINER contains invalid characters.");
  }
  if (!/^[1-9]\d*(?:m|g)$/.test(memoryLimit) || !/^\d+(?:\.\d+)?$/.test(cpuLimit) || Number(cpuLimit) <= 0 || !/^[1-9]\d*$/.test(pidsLimit)) {
    throw new Error("Container resource limits have an invalid format.");
  }
}

function publicRepositoryUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "github.com" || url.port || url.username || url.password || url.search || url.hash) return null;
  const match = url.pathname.match(/^\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  if (!match || match[1] === "." || match[1] === ".." || match[2] === "." || match[2] === "..") return null;
  return `https://github.com/${match[1]}/${match[2].replace(/\.git$/, "")}.git`;
}

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "");
}

function safeProjectId(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function userById(id) {
  return users.find((user) => user.id === id);
}

function publicUser(user) {
  if (!user) return null;
  const { password_hash, password_salt, passwordHash, passwordSalt, ...visible } = user;
  return visible;
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function effectiveQuotas(user) {
  if (user.role === "admin") {
    return {
      max_services: null,
      monthly_builds: null,
      storage_gb: null,
      ram_mb: null,
      cpu_cores: null,
      bandwidth_gb: null,
      max_concurrent_builds: null,
      auto_sleep: false,
      plan_id: null
    };
  }
  const plan = plans.find((item) => item.id === user.plan_id) || plans.find((item) => item.id === "free");
  const overrides = user.overrides || {};
  const expiry = overrides.expires_at ? Date.parse(overrides.expires_at) : NaN;
  const overridesActive = !overrides.expires_at || (Number.isFinite(expiry) && expiry > Date.now());
  const quota = (key) => overridesActive && Object.hasOwn(overrides, key) ? overrides[key] : plan[key];
  return {
    max_services: quota("max_services"),
    monthly_builds: quota("monthly_builds"),
    storage_gb: quota("storage_gb"),
    ram_mb: quota("ram_mb"),
    cpu_cores: quota("cpu_cores"),
    bandwidth_gb: overridesActive ? overrides.bandwidth_gb ?? null : null,
    max_concurrent_builds: plan.max_concurrent_builds,
    auto_sleep: plan.auto_sleep,
    plan_id: plan.id
  };
}

function usageForUser(userId, storageBytes = 0) {
  const month = currentMonth();
  return {
    services: projects.filter((project) => project.owner_id === userId).length,
    monthly_builds: builds.filter((build) => build.user_id === userId && build.month === month).length,
    concurrent_builds: builds.filter((build) => build.user_id === userId && build.status === "building").length,
    storage_bytes: storageBytes,
    bandwidth_bytes: bandwidthUsage[`${userId}:${month}`] || 0
  };
}

function auditEvent(actor, action, targetUserId = null, details = {}) {
  auditLog.push({
    id: randomUUID(),
    actor_id: actor?.id || null,
    actor_email: actor?.email || "system",
    action,
    target_user_id: targetUserId,
    details,
    created_at: new Date().toISOString()
  });
  if (auditLog.length > 5000) auditLog = auditLog.slice(-5000);
}

function updateBuild(buildId, status) {
  const build = builds.find((item) => item.id === buildId);
  if (!build) return;
  build.status = status;
  build.finished_at = new Date().toISOString();
}

function publicProject(project) {
  const { buildLog, environment, ...visible } = project;
  return visible;
}

function encryptEnvironment(value) {
  if (!value) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretsKey, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return { iv: iv.toString("hex"), tag: cipher.getAuthTag().toString("hex"), value: encrypted.toString("hex") };
}

function decryptEnvironment(encrypted) {
  if (!encrypted) return "";
  const decipher = createDecipheriv("aes-256-gcm", secretsKey, Buffer.from(encrypted.iv, "hex"));
  decipher.setAuthTag(Buffer.from(encrypted.tag, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted.value, "hex")), decipher.final()]).toString("utf8");
}

function validateEnvironment(value) {
  if (value === undefined || value === "") return "";
  if (typeof value !== "string" || Buffer.byteLength(value, "utf8") > 8192) {
    throw Object.assign(new Error("Environment variables must be text no larger than 8 KB."), { status: 400 });
  }
  const seen = new Set();
  const entries = [];
  for (const [index, rawLine] of value.split(/\r?\n/).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const splitAt = rawLine.indexOf("=");
    const key = splitAt < 0 ? "" : rawLine.slice(0, splitAt).trim();
    const variableValue = splitAt < 0 ? "" : rawLine.slice(splitAt + 1);
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || variableValue.includes("\0") || variableValue.length > 4096) {
      throw Object.assign(new Error(`Invalid environment variable on line ${index + 1}. Use KEY=value with a single-line value.`), { status: 400 });
    }
    if (seen.has(key)) throw Object.assign(new Error(`Environment variable ${key} is defined more than once.`), { status: 400 });
    seen.add(key);
    entries.push(`${key}=${variableValue}`);
    if (entries.length > 32) throw Object.assign(new Error("A project can have up to 32 environment variables."), { status: 400 });
  }
  return entries.join("\n");
}

async function saveProjects() {
  const snapshot = JSON.stringify({
    version: 2,
    users,
    sessions,
    plans,
    projects,
    builds,
    audit_log: auditLog,
    bandwidth_usage: bandwidthUsage,
    access_log_since: accessLogSince,
    access_log_seen: accessLogSeen
  }, null, 2);
  const write = projectWriteQueue.then(async () => {
    const temporary = `${stateFile}.${randomUUID()}.tmp`;
    await writeFile(temporary, snapshot, { mode: 0o600 });
    await rename(temporary, stateFile);
  });
  projectWriteQueue = write.catch(() => {});
  await write;
}

async function loadProjects() {
  try {
    const data = await readFile(stateFile, "utf8");
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed)) {
      projects = parsed.filter((project) => project && safeProjectId(project.id) && typeof project.slug === "string");
      return;
    }
    if (!parsed || typeof parsed !== "object") throw new Error("Platform state must be a JSON object.");
    users = Array.isArray(parsed.users) ? parsed.users : [];
    sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    plans = Array.isArray(parsed.plans) && parsed.plans.length ? parsed.plans : defaultPlans.map((plan) => ({ ...plan }));
    projects = Array.isArray(parsed.projects) ? parsed.projects.filter((project) => project && safeProjectId(project.id) && typeof project.slug === "string") : [];
    builds = Array.isArray(parsed.builds) ? parsed.builds : [];
    auditLog = Array.isArray(parsed.audit_log) ? parsed.audit_log : [];
    bandwidthUsage = parsed.bandwidth_usage && typeof parsed.bandwidth_usage === "object" ? parsed.bandwidth_usage : {};
    if (typeof parsed.access_log_since === "string" && Number.isFinite(Date.parse(parsed.access_log_since))) {
      accessLogSince = parsed.access_log_since;
    }
    accessLogSeen = Array.isArray(parsed.access_log_seen)
      ? parsed.access_log_seen.filter((item) => typeof item === "string" && /^[a-f0-9]{64}$/.test(item)).slice(-10000)
      : [];
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function passwordRecord(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return { password_salt: salt.toString("hex"), password_hash: hash.toString("hex") };
}

async function verifyPassword(user, candidate) {
  if (!user || typeof candidate !== "string" || candidate.length > 1024) return false;
  const expected = Buffer.from(user.password_hash, "hex");
  if (expected.length !== 64) return false;
  const candidateHash = await scrypt(candidate, Buffer.from(user.password_salt, "hex"), 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(candidateHash, expected);
}

async function ensureOwnerAccount() {
  let owner = users.find((user) => user.role === "admin");
  if (!owner) {
    const credentials = await passwordRecord(adminPassword);
    owner = {
      id: randomUUID(),
      email: adminEmail,
      name: "Workspace owner",
      role: "admin",
      status: "approved",
      plan_id: null,
      overrides: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...credentials
    };
    users.push(owner);
    auditEvent(owner, "owner.bootstrap");
  }
  for (const project of projects) if (!project.owner_id) project.owner_id = owner.id;
  await saveProjects();
}

function getSession(request) {
  const cookie = request.headers.cookie || "";
  const token = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const session = sessions.find((item) => item.token_hash === tokenHash);
  if (!session || session.expires_at <= Date.now()) return null;
  const user = userById(session.user_id);
  if (!user || !["approved", "active"].includes(user.status)) return null;
  return { tokenHash, session, user };
}

async function readJson(request) {
  const contentType = request.headers["content-type"] || "";
  if (!contentType.toLowerCase().startsWith("application/json")) throw Object.assign(new Error("Content-Type must be application/json."), { status: 415 });
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > maxRequestBytes) throw Object.assign(new Error("Request body is too large."), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Request body must be valid JSON."), { status: 400 });
  }
}

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers
  });
  response.end(JSON.stringify(value));
}

function sendError(response, error) {
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(error);
  sendJson(response, status, { error: status >= 500 ? "The hosting server could not complete the request." : error.message });
}

function sameOrigin(request) {
  const origin = request.headers.origin;
  const host = request.headers.host;
  if (typeof origin !== "string" || typeof host !== "string") return false;
  try {
    const parsedOrigin = new URL(origin);
    const forwardedProto = request.headers["x-forwarded-proto"];
    const expectedProtocol = (typeof forwardedProto === "string" ? forwardedProto.split(",")[0] : "http").trim().toLowerCase();
    return parsedOrigin.host.toLowerCase() === host.toLowerCase() && parsedOrigin.protocol === `${expectedProtocol}:`;
  } catch {
    return false;
  }
}

function requireSameOrigin(request) {
  if (!sameOrigin(request)) throw Object.assign(new Error("Cross-origin request rejected."), { status: 403 });
}

function requireAuthentication(request) {
  const session = getSession(request);
  if (!session) throw Object.assign(new Error("Authentication required."), { status: 401 });
  return session.user;
}

function requireAdmin(request) {
  const user = requireAuthentication(request);
  if (user.role !== "admin") throw Object.assign(new Error("Administrator access required."), { status: 403 });
  return user;
}

function sessionsForUser(userId) {
  return sessions.filter((session) => session.user_id === userId);
}

function revokeSessions(userId) {
  sessions = sessions.filter((session) => session.user_id !== userId);
}

async function measureStorageByUser(projectList = projects) {
  const withVolumes = projectList.filter((project) => project.containerName);
  if (!withVolumes.length) return {};
  const args = [
    "run", "--rm", "--network", "none", "--memory", "64m", "--cpus", "0.25",
    "--pids-limit", "16", "--security-opt", "no-new-privileges:true", "--cap-drop", "ALL"
  ];
  for (const project of withVolumes) {
    args.push("--mount", `type=volume,source=maxhosting_${project.slug}_data,target=/volumes/${project.slug},readonly`);
  }
  args.push("busybox:1.37", "sh", "-c", "du -sk /volumes/* 2>/dev/null || true");
  const output = await docker(args, { timeoutMs: 30000 });
  const bytesBySlug = {};
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^(\d+)\s+\/volumes\/([a-z0-9-]+)$/);
    if (match) bytesBySlug[match[2]] = Number(match[1]) * 1024;
  }
  const bytesByUser = {};
  for (const project of withVolumes) {
    bytesByUser[project.owner_id] = (bytesByUser[project.owner_id] || 0) + (bytesBySlug[project.slug] || 0);
  }
  return bytesByUser;
}

async function startBuild(user, project) {
  const quota = effectiveQuotas(user);
  const month = currentMonth();
  const userBuilds = builds.filter((build) => build.user_id === user.id);
  if (quota.monthly_builds !== null && userBuilds.filter((build) => build.month === month).length >= quota.monthly_builds) {
    throw Object.assign(new Error(`Monthly build quota reached (${quota.monthly_builds}).`), { status: 429 });
  }
  if (quota.max_concurrent_builds !== null && userBuilds.filter((build) => build.status === "building").length >= quota.max_concurrent_builds) {
    throw Object.assign(new Error(`Concurrent build limit reached (${quota.max_concurrent_builds}).`), { status: 429 });
  }
  const build = {
    id: randomUUID(),
    user_id: user.id,
    project_id: project.id,
    month,
    status: "building",
    started_at: new Date().toISOString(),
    finished_at: null
  };
  builds.push(build);
  try {
    await assertStorageQuota(user);
    auditEvent(user, "build.started", user.id, { project_id: project.id, build_id: build.id });
    await saveProjects();
    return build;
  } catch (error) {
    builds = builds.filter((item) => item.id !== build.id);
    throw error;
  }
}

async function assertStorageQuota(user) {
  const quota = effectiveQuotas(user);
  if (quota.storage_gb === null) return;
  const storageByUser = await measureStorageByUser();
  const usedGb = (storageByUser[user.id] || 0) / 1024 ** 3;
  if (usedGb >= quota.storage_gb) {
    throw Object.assign(new Error(`Storage quota reached (${quota.storage_gb} GB). Remove data or contact an administrator.`), { status: 429 });
  }
}

async function enforceStorageCaps() {
  const storageByUser = await measureStorageByUser();
  for (const user of users) {
    if (user.role === "admin") continue;
    const quota = effectiveQuotas(user);
    if (quota.storage_gb === null || (storageByUser[user.id] || 0) <= quota.storage_gb * 1024 ** 3) continue;
    let stoppedService = false;
    for (const project of projects.filter((item) => item.owner_id === user.id && item.containerName)) {
      if (!["running", "sleeping", "starting"].includes(project.status)) continue;
      await docker(["stop", "--time", "5", project.containerName]).catch((error) => {
        if (!/not running|no such container|not found/i.test(error.message)) throw error;
      });
      stoppedService = true;
      await setProjectStatus(project.id, {
        status: "stopped",
        domainDisabled: project.type === "web",
        error: "Service stopped because the account exceeded its persistent storage quota.",
        updatedAt: new Date().toISOString()
      });
    }
    if (stoppedService) {
      auditEvent(null, "user.storage_quota_exceeded", user.id, { storage_bytes: storageByUser[user.id], quota_gb: quota.storage_gb });
    }
  }
  await saveProjects();
}

async function disableUserWebServices(user, reason) {
  const webServices = projects.filter((project) => project.owner_id === user.id && project.type === "web" && project.containerName);
  for (const project of webServices) {
    await docker(["stop", "--time", "5", project.containerName]).catch((error) => {
      if (!/not running|no such container|not found/i.test(error.message)) throw error;
    });
    await setProjectStatus(project.id, {
      status: "stopped",
      domainDisabled: true,
      error: reason,
      updatedAt: new Date().toISOString()
    });
  }
}

async function collectTraefikAccessLogs() {
  const since = new Date(Math.max(0, Date.parse(accessLogSince) - 5000)).toISOString();
  const output = await docker(["logs", "--since", since, "--timestamps", "--tail", "5000", traefikContainer], {
    timeoutMs: 15000,
    outputLimit: 5 * 1024 * 1024
  });
  const seen = new Set(accessLogSeen);
  for (const line of output.split(/\r?\n/)) {
    const jsonStart = line.indexOf("{");
    if (jsonStart < 0) continue;
    let event;
    try {
      event = JSON.parse(line.slice(jsonStart));
    } catch {
      continue;
    }
    if (typeof event.RequestHost !== "string") continue;
    const key = createHash("sha256").update(line).digest("hex");
    if (seen.has(key)) continue;
    seen.add(key);
    const host = event.RequestHost.toLowerCase().split(":")[0];
    const project = projects.find((item) => item.type === "web" && host === `${item.slug}.${appDomain}`);
    if (!project || project.domainDisabled) continue;
    const eventTime = Date.parse(event.StartUTC || event.StartLocal || line.slice(0, jsonStart).trim().split(/\s+/).at(-1));
    project.lastRequestAt = Number.isFinite(eventTime) ? new Date(eventTime).toISOString() : new Date().toISOString();
    const bytes = Number(event.DownstreamContentSize);
    if (Number.isFinite(bytes) && bytes > 0) {
      const owner = userById(project.owner_id);
      if (owner) {
        const month = Number.isFinite(eventTime) ? new Date(eventTime).toISOString().slice(0, 7) : currentMonth();
        const keyByMonth = `${owner.id}:${month}`;
        bandwidthUsage[keyByMonth] = (bandwidthUsage[keyByMonth] || 0) + bytes;
        const quota = effectiveQuotas(owner);
        if (month === currentMonth() && quota.bandwidth_gb !== null && bandwidthUsage[keyByMonth] > quota.bandwidth_gb * 1024 ** 3) {
          await disableUserWebServices(owner, "Web services stopped because the account exceeded its bandwidth quota.");
          auditEvent(null, "user.bandwidth_quota_exceeded", owner.id, {
            bandwidth_bytes: bandwidthUsage[keyByMonth],
            quota_gb: quota.bandwidth_gb
          });
        }
      }
    }
  }
  accessLogSeen = [...seen].slice(-10000);
  accessLogSince = new Date(Date.now() - 5000).toISOString();
  await saveProjects();
}

async function enforceIdleSleep() {
  const now = Date.now();
  for (const project of projects) {
    if (project.type !== "web" || project.status !== "running" || !project.autoSleepEnabled || !project.lastRequestAt || deploymentJobs.has(project.id)) continue;
    if (now - Date.parse(project.lastRequestAt) < 15 * 60 * 1000) continue;
    await docker(["stop", "--time", "5", project.containerName]);
    await setProjectStatus(project.id, { status: "sleeping", updatedAt: new Date().toISOString() });
    auditEvent(null, "service.auto_slept", project.owner_id, { project_id: project.id });
  }
}

async function handleAppDomain(request, response, url) {
  const host = String(request.headers.host || "").toLowerCase().split(":")[0];
  const suffix = `.${appDomain}`;
  if (!host.endsWith(suffix)) return false;
  const slug = host.slice(0, -suffix.length);
  if (!/^[a-z0-9-]{1,40}$/.test(slug)) return false;
  const project = projects.find((item) => item.slug === slug && item.type === "web");
  if (!project || project.domainDisabled) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    response.end("This service is unavailable.");
    return true;
  }
  const owner = userById(project.owner_id);
  if (!owner || !["approved", "active"].includes(owner.status)) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    response.end("This service is unavailable.");
    return true;
  }
  if (project.status === "sleeping" && project.containerName) {
    await docker(["start", project.containerName]);
    await setProjectStatus(project.id, { status: "starting", updatedAt: new Date().toISOString() });
    auditEvent(null, "service.auto_wake_requested", owner.id, { project_id: project.id });
    await saveProjects();
  }
  const refreshUrl = `https://${host}${url.pathname}${url.search}`;
  if (!["sleeping", "starting", "deploying"].includes(project.status)) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    response.end("This service is stopped.");
    return true;
  }
  const htmlUrl = refreshUrl.replace(/[&"<>]/g, (character) => ({
    "&": "&amp;", "\"": "&quot;", "<": "&lt;", ">": "&gt;"
  })[character]);
  const body = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="5;url=${htmlUrl}"><title>Waking service</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111312;color:#e7e9e7;font:15px system-ui}main{max-width:430px;padding:32px;text-align:center;border:1px solid #292c2a;border-radius:12px;background:#171918}i{display:block;width:24px;height:24px;margin:0 auto 20px;border:2px solid #353b31;border-top-color:#d9ff69;border-radius:50%;animation:s .8s linear infinite}@keyframes s{to{transform:rotate(360deg)}}p{color:#989e98;line-height:1.6}a{color:#d9ff69}</style><main><i></i><h1>Waking your service</h1><p>This service was sleeping to save resources. It will be available in a few seconds.</p><p><a href="${htmlUrl}">Try again</a></p></main></html>`;
  response.writeHead(503, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Retry-After": "5",
    "Refresh": `5; url=${refreshUrl}`
  });
  response.end(body);
  return true;
}

function effectivePlan(planId) {
  return plans.find((plan) => plan.id === planId) || plans.find((plan) => plan.id === "free");
}

function validateOverrides(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw Object.assign(new Error("Overrides must be an object."), { status: 400 });
  }
  const allowed = new Set(["max_services", "monthly_builds", "storage_gb", "ram_mb", "cpu_cores", "bandwidth_gb", "expires_at"]);
  if (Object.keys(value).some((key) => !allowed.has(key))) {
    throw Object.assign(new Error("Overrides contain an unsupported quota."), { status: 400 });
  }
  const result = {};
  const rules = {
    max_services: [0, 10000, true],
    monthly_builds: [0, 1000000, true],
    storage_gb: [0, 100000, false],
    ram_mb: [64, 1048576, true],
    cpu_cores: [0.1, 256, false],
    bandwidth_gb: [0, 1000000, false]
  };
  for (const [key, [min, max, integer]] of Object.entries(rules)) {
    if (!(key in value)) continue;
    const quotaValue = value[key];
    if (quotaValue === null || quotaValue === "") {
      result[key] = null;
      continue;
    }
    if (typeof quotaValue !== "number" || !Number.isFinite(quotaValue) || quotaValue < min || quotaValue > max || (integer && !Number.isInteger(quotaValue))) {
      throw Object.assign(new Error(`Invalid ${key} quota override.`), { status: 400 });
    }
    result[key] = quotaValue;
  }
  if ("expires_at" in value) {
    if (value.expires_at === null || value.expires_at === "") result.expires_at = null;
    else {
      const expiry = Date.parse(value.expires_at);
      if (!Number.isFinite(expiry) || expiry <= Date.now()) throw Object.assign(new Error("Override expiry must be a future date."), { status: 400 });
      result.expires_at = new Date(expiry).toISOString();
    }
  }
  return result;
}

function enforceLoginRateLimit(request) {
  const forwarded = request.headers["x-forwarded-for"];
  const forwardedAddress = typeof forwarded === "string" ? forwarded.split(",").at(-1).trim() : "";
  const address = isIP(forwardedAddress) ? forwardedAddress : request.socket.remoteAddress || "unknown";
  const now = Date.now();
  const current = loginAttempts.get(address);
  if (!current || current.resetAt <= now) {
    loginAttempts.set(address, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return;
  }
  if (current.count >= 8) throw Object.assign(new Error("Too many sign-in attempts. Try again in 15 minutes."), { status: 429 });
  current.count += 1;
}

function appendBuildLog(project, text) {
  project.buildLog = `${project.buildLog || ""}${text}`.slice(-maxLogChars);
}

function runCommand(binary, args, { timeoutMs = 10 * 60 * 1000, outputLimit = maxLogChars, onOutput } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, {
      cwd: dataDir,
      env: {
        HOME: dataDir,
        PATH: process.env.PATH || "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
      },
      stdio: ["ignore", "pipe", "pipe"]
    });
    let output = "";
    let finished = false;
    const append = (chunk) => {
      const text = chunk.toString();
      output = `${output}${text}`.slice(-outputLimit);
      if (onOutput) onOutput(text);
    };
    child.stdout.on("data", append);
    child.stderr.on("data", append);
    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      child.kill("SIGTERM");
      const forceTimer = setTimeout(() => child.kill("SIGKILL"), 5000);
      forceTimer.unref();
      reject(new Error(`${binary} command timed out. ${output.slice(-2000)}`));
    }, timeoutMs);
    timer.unref();
    child.on("error", (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      reject(new Error(`Unable to start ${binary}: ${error.message}`));
    });
    child.on("close", (code, signal) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (code === 0) resolve(output);
      else reject(new Error(`${binary} exited with ${signal || `code ${code}`}. ${output.slice(-3000)}`));
    });
  });
}

async function docker(args, options = {}) {
  return runCommand("docker", args, options);
}

function projectNetwork(project) {
  return `maxhosting_${project.slug}`;
}

function containerName(project) {
  return `maxhosting-${project.slug}`;
}

function serviceUrl(project) {
  return project.type === "web" ? `https://${project.slug}.${appDomain}` : null;
}

async function ensureNetwork(project) {
  const network = projectNetwork(project);
  try {
    await docker(["network", "inspect", network]);
  } catch {
    await docker(["network", "create", "--label", "com.maxhosting.managed=true", network]);
  }
  if (project.type === "web") {
    try {
      await docker(["network", "connect", network, traefikContainer]);
    } catch (error) {
      if (!/already exists|already connected/i.test(error.message)) throw error;
    }
  }
  return network;
}

async function ensurePersistentVolume(project) {
  const volume = `maxhosting_${project.slug}_data`;
  try {
    await docker(["volume", "inspect", volume]);
  } catch {
    await docker(["volume", "create", "--label", "com.maxhosting.managed=true", volume]);
  }
  return volume;
}

async function hasDockerfile(directory) {
  try {
    const info = await stat(path.join(directory, "Dockerfile"));
    return info.isFile();
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

async function readOptional(file) {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
}

function procfileCommands(contents) {
  const commands = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const match = rawLine.match(/^\s*(web|worker):\s*(.+?)\s*$/);
    if (match) commands[match[1]] = match[2];
  }
  return commands;
}

async function createStaticDockerfile(directory, sourceDirectory = ".") {
  await writeFile(
    path.join(directory, "max-hosting-nginx.conf"),
    "server {\n  listen 8080;\n  server_name _;\n  root /usr/share/nginx/html;\n  index index.html;\n  location / { try_files $uri $uri/ /index.html; }\n}\n",
    { flag: "wx", mode: 0o600 }
  );
  const source = sourceDirectory === "." ? "COPY . /usr/share/nginx/html\nRUN rm -f /usr/share/nginx/html/Dockerfile /usr/share/nginx/html/.dockerignore /usr/share/nginx/html/max-hosting-nginx.conf" : `COPY ${sourceDirectory}/ /usr/share/nginx/html/`;
  await writeFile(
    path.join(directory, "Dockerfile"),
    `FROM nginx:alpine\n${source}\nCOPY max-hosting-nginx.conf /etc/nginx/conf.d/default.conf\nEXPOSE 8080\n`,
    { flag: "wx", mode: 0o600 }
  );
}

async function createNodeDockerfile(project, directory, commands, packageJson) {
  const scripts = packageJson.scripts || {};
  const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
  const lock = await exists(path.join(directory, "pnpm-lock.yaml")) ? "pnpm"
    : await exists(path.join(directory, "yarn.lock")) ? "yarn" : "npm";
  const install = lock === "pnpm" ? "corepack enable && pnpm install --frozen-lockfile"
    : lock === "yarn" ? "corepack enable && yarn install --frozen-lockfile"
      : await exists(path.join(directory, "package-lock.json")) ? "npm ci" : "npm install";
  const run = (script) => lock === "npm" ? `npm run ${script}` : `${lock} run ${script}`;
  const start = commands[project.type === "worker" ? "worker" : "web"]
    || (typeof scripts.start === "string" ? run("start") : "");

  if (project.type === "web" && !start && typeof scripts.build === "string" && (dependencies.vite || dependencies["react-scripts"] || dependencies.astro || dependencies.parcel)) {
    const output = dependencies["react-scripts"] ? "build" : "dist";
    await writeFile(
      path.join(directory, "max-hosting-nginx.conf"),
      "server {\n  listen 8080;\n  server_name _;\n  root /usr/share/nginx/html;\n  index index.html;\n  location / { try_files $uri $uri/ /index.html; }\n}\n",
      { flag: "wx", mode: 0o600 }
    );
    await writeFile(
      path.join(directory, "Dockerfile"),
      `FROM node:22-alpine AS build\nWORKDIR /app\nCOPY . .\nRUN ${install} && ${run("build")}\nFROM nginx:alpine\nCOPY --from=build /app/${output}/ /usr/share/nginx/html/\nCOPY max-hosting-nginx.conf /etc/nginx/conf.d/default.conf\nEXPOSE 8080\n`,
      { flag: "wx", mode: 0o600 }
    );
    return;
  }

  const entrypoints = project.type === "worker"
    ? ["bot.js", "worker.js", "main.js", "index.js"]
    : ["server.js", "app.js", "index.js", "main.js"];
  let resolvedEntry = "";
  for (const file of entrypoints) {
    if (await exists(path.join(directory, file))) {
      resolvedEntry = file;
      break;
    }
  }
  const command = start || (resolvedEntry ? `node ${resolvedEntry}` : "");
  if (!command) throw new Error("Could not detect a start command. Add a Procfile or Dockerfile to your repository.");
  const generated = `FROM node:22-alpine\nWORKDIR /app\nCOPY . .\nRUN ${install}\nENV PORT=8080\nEXPOSE 8080\nCMD ["sh", "-lc", ${JSON.stringify(`exec ${command}`)}]\n`;
  await writeFile(path.join(directory, "Dockerfile"), generated, { flag: "wx", mode: 0o600 });
}

async function createPythonDockerfile(project, directory, commands) {
  const requirements = await readOptional(path.join(directory, "requirements.txt"));
  const pyprojectExists = await exists(path.join(directory, "pyproject.toml"));
  if (!requirements && !pyprojectExists) return false;
  const dependencyList = requirements.toLowerCase();
  let inferred = "";
  if (project.type === "worker") {
    for (const file of ["bot.py", "worker.py", "main.py"]) {
      if (await exists(path.join(directory, file))) {
        inferred = `python ${file}`;
        break;
      }
    }
  } else if (dependencyList.includes("fastapi")) {
    inferred = await exists(path.join(directory, "app.py"))
      ? "uvicorn app:app --host 0.0.0.0 --port 8080"
      : "uvicorn main:app --host 0.0.0.0 --port 8080";
  } else if (dependencyList.includes("flask")) {
    inferred = "python -m flask --app app.py run --host 0.0.0.0 --port 8080";
  }
  const resolved = commands[project.type === "worker" ? "worker" : "web"] || inferred;
  if (!resolved) throw new Error("Could not detect a Python start command. Add a Procfile or Dockerfile.");
  const install = requirements
    ? "RUN pip install --no-cache-dir -r requirements.txt"
    : "RUN pip install --no-cache-dir .";
  const contents = `FROM python:3.12-slim\nWORKDIR /app\nCOPY . .\n${install}\nENV PORT=8080\nEXPOSE 8080\nCMD ["sh", "-lc", ${JSON.stringify(`exec ${resolved}`)}]\n`;
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
  return true;
}

async function createGoDockerfile(directory) {
  const contents = "FROM golang:1.24-alpine AS build\nWORKDIR /src\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /app .\nFROM alpine:3.21\nWORKDIR /app\nCOPY --from=build /app /app\nENV PORT=8080\nEXPOSE 8080\nENTRYPOINT [\"/app\"]\n";
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
}

async function createJavaDockerfile(directory) {
  const contents = "FROM maven:3.9-eclipse-temurin-21 AS build\nWORKDIR /app\nCOPY . .\nRUN mvn -B -DskipTests package && artifact=$(find target -maxdepth 1 -type f -name '*.jar' ! -name '*-sources.jar' ! -name '*-javadoc.jar' | head -n 1) && test -n \"$artifact\" && cp \"$artifact\" /app.jar\nFROM eclipse-temurin:21-jre\nWORKDIR /app\nCOPY --from=build /app.jar /app.jar\nENV PORT=8080\nEXPOSE 8080\nENTRYPOINT [\"java\", \"-jar\", \"/app.jar\"]\n";
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
}

async function createDotnetDockerfile(directory) {
  const projectFile = (await readdir(directory)).find((file) => file.endsWith(".csproj"));
  if (!projectFile || !/^[A-Za-z0-9._-]+\.csproj$/.test(projectFile)) {
    throw new Error("Could not detect a .NET project file in the repository root.");
  }
  const assembly = projectFile.slice(0, -".csproj".length);
  const contents = `FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build\nWORKDIR /src\nCOPY . .\nRUN dotnet publish ${projectFile} -c Release -o /out\nFROM mcr.microsoft.com/dotnet/aspnet:8.0\nWORKDIR /app\nCOPY --from=build /out .\nENV ASPNETCORE_URLS=http://+:8080\nEXPOSE 8080\nENTRYPOINT ["dotnet", "${assembly}.dll"]\n`;
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
}

async function createRubyDockerfile(project, directory, commands) {
  const command = commands[project.type === "worker" ? "worker" : "web"]
    || (project.type === "web" && await exists(path.join(directory, "config", "application.rb"))
      ? "bundle exec rails server -b 0.0.0.0 -p 8080"
      : await exists(path.join(directory, "app.rb")) ? "bundle exec ruby app.rb" : "");
  if (!command) throw new Error("Could not detect a Ruby start command. Add a Procfile or Dockerfile.");
  const contents = `FROM ruby:3.3-alpine\nRUN apk add --no-cache build-base\nWORKDIR /app\nCOPY . .\nRUN bundle install\nENV PORT=8080\nEXPOSE 8080\nCMD ["sh", "-lc", ${JSON.stringify(`exec ${command}`)}]\n`;
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
}

async function createPhpDockerfile(project, directory, commands) {
  let command = commands[project.type === "worker" ? "worker" : "web"];
  if (!command && project.type === "web") {
    const publicDir = await exists(path.join(directory, "public", "index.php")) ? "public" : ".";
    command = `php -S 0.0.0.0:8080 -t ${publicDir}`;
  }
  if (!command && await exists(path.join(directory, "bot.php"))) command = "php bot.php";
  if (!command) throw new Error("Could not detect a PHP start command. Add a Procfile or Dockerfile.");
  const lockCopy = await exists(path.join(directory, "composer.lock")) ? "COPY composer.json composer.lock ./" : "COPY composer.json ./";
  const contents = `FROM composer:2 AS dependencies\nWORKDIR /app\n${lockCopy}\nRUN composer install --no-dev --no-interaction --prefer-dist\nFROM php:8.3-cli-alpine\nWORKDIR /app\nCOPY . .\nCOPY --from=dependencies /app/vendor ./vendor\nENV PORT=8080\nEXPOSE 8080\nCMD ["sh", "-lc", ${JSON.stringify(`exec ${command}`)}]\n`;
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
}

async function createRustDockerfile(directory) {
  const manifest = await readOptional(path.join(directory, "Cargo.toml"));
  const packageName = manifest.match(/^\s*name\s*=\s*"([A-Za-z0-9_-]+)"/m)?.[1];
  if (!packageName) throw new Error("Could not read the Rust package name from Cargo.toml.");
  const contents = `FROM rust:1.84-alpine AS build\nRUN apk add --no-cache musl-dev\nWORKDIR /src\nCOPY . .\nRUN cargo build --release\nFROM alpine:3.21\nWORKDIR /app\nCOPY --from=build /src/target/release/${packageName} /app/service\nENV PORT=8080\nEXPOSE 8080\nENTRYPOINT [\"/app/service\"]\n`;
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
}

async function createDenoDockerfile(project, directory, commands) {
  const command = commands[project.type === "worker" ? "worker" : "web"] || `deno run --allow-net ${project.type === "web" ? "--allow-env" : ""} main.ts`;
  const contents = `FROM denoland/deno:alpine\nWORKDIR /app\nCOPY . .\nRUN deno cache main.ts\nENV PORT=8080\nEXPOSE 8080\nCMD ["sh", "-lc", ${JSON.stringify(`exec ${command}`)}]\n`;
  await writeFile(path.join(directory, "Dockerfile"), contents, { flag: "wx", mode: 0o600 });
}

async function prepareBuildContext(project, directory) {
  if (await hasDockerfile(directory)) return;
  const procfile = procfileCommands(await readOptional(path.join(directory, "Procfile")));
  const ignorePath = path.join(directory, ".dockerignore");
  const existingIgnore = await readOptional(ignorePath);
  const requiredIgnore = [".git", ".env", ".env.*", "node_modules", "data", "letsencrypt"];
  const ignoreLines = new Set(existingIgnore.split(/\r?\n/).map((line) => line.trim()));
  const extraIgnore = requiredIgnore.filter((line) => !ignoreLines.has(line));
  if (extraIgnore.length) await writeFile(ignorePath, `${existingIgnore}${existingIgnore && !existingIgnore.endsWith("\n") ? "\n" : ""}${extraIgnore.join("\n")}\n`, { mode: 0o600 });

  if (await exists(path.join(directory, "package.json"))) {
    let packageJson;
    try {
      packageJson = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    } catch {
      throw new Error("package.json is not valid JSON.");
    }
    await createNodeDockerfile(project, directory, procfile, packageJson);
    return;
  }
  if (await createPythonDockerfile(project, directory, procfile)) return;
  if (await exists(path.join(directory, "go.mod"))) {
    await createGoDockerfile(directory);
    return;
  }
  if (await exists(path.join(directory, "pom.xml"))) {
    await createJavaDockerfile(directory);
    return;
  }
  if ((await readdir(directory)).some((file) => file.endsWith(".csproj"))) {
    await createDotnetDockerfile(directory);
    return;
  }
  if (await exists(path.join(directory, "Gemfile"))) {
    await createRubyDockerfile(project, directory, procfile);
    return;
  }
  if (await exists(path.join(directory, "composer.json"))) {
    await createPhpDockerfile(project, directory, procfile);
    return;
  }
  if (await exists(path.join(directory, "Cargo.toml"))) {
    await createRustDockerfile(directory);
    return;
  }
  if (await exists(path.join(directory, "deno.json")) || await exists(path.join(directory, "deno.jsonc"))) {
    await createDenoDockerfile(project, directory, procfile);
    return;
  }
  if (project.type === "web" && (await exists(path.join(directory, "index.html")) || await exists(path.join(directory, "public", "index.html")))) {
    const source = await exists(path.join(directory, "public", "index.html")) ? "public" : ".";
    await createStaticDockerfile(directory, source);
    return;
  }
  throw new Error("Could not detect a supported project. Add a Dockerfile or Procfile to your repository.");
}

function dockerRunArguments(project, image, network, volume, environmentFile, user) {
  const quota = effectiveQuotas(user);
  const args = [
    "run", "--detach",
    "--name", containerName(project),
    "--restart", "unless-stopped",
    "--init",
    "--pids-limit", pidsLimit,
    "--security-opt", "no-new-privileges:true",
    "--cap-drop", "ALL",
    "--tmpfs", "/tmp:rw,noexec,nosuid,size=64m",
    "--network", network,
    "--mount", `type=volume,source=${volume},target=/data`,
    "--label", "com.maxhosting.managed=true",
    "--label", `com.maxhosting.project=${project.id}`,
    "--label", `traefik.enable=${project.type === "web"}`,
    "--label", `traefik.docker.network=${network}`
  ];
  if (quota.ram_mb !== null) args.push("--memory", `${quota.ram_mb}m`);
  else if (user.role === "admin") args.push("--memory", memoryLimit);
  if (quota.cpu_cores !== null) args.push("--cpus", String(quota.cpu_cores));
  else if (user.role === "admin") args.push("--cpus", cpuLimit);
  if (environmentFile) args.push("--env-file", environmentFile);
  if (project.type === "web") {
    const router = project.slug;
    const hostRule = `Host(\`${project.slug}.${appDomain}\`)`;
    args.push(
      "--label", `traefik.http.routers.${router}.rule=${hostRule}`,
      "--label", `traefik.http.routers.${router}.entrypoints=websecure`,
      "--label", `traefik.http.routers.${router}.tls.certresolver=letsencrypt`,
      "--label", `traefik.http.routers.${router}.service=${router}`,
      "--label", `traefik.http.services.${router}.loadbalancer.server.port=${project.port}`
    );
  }
  args.push(image);
  return args;
}

async function setProjectStatus(projectId, patch) {
  projects = projects.map((project) => project.id === projectId ? { ...project, ...patch } : project);
  await saveProjects();
  return projects.find((project) => project.id === projectId);
}

async function deployProject(projectId, buildId) {
  if (deploymentJobs.has(projectId)) return;
  deploymentJobs.add(projectId);
  let project = projects.find((item) => item.id === projectId);
  if (!project) {
    deploymentJobs.delete(projectId);
    return;
  }
  const deploymentId = randomUUID().replaceAll("-", "").slice(0, 12);
  const image = `maxhosting/${project.slug}:${deploymentId}`;
  const directory = path.join(buildDir, project.id);
  const container = containerName(project);
  const user = userById(project.owner_id);
  try {
    if (!user || !["approved", "active"].includes(user.status)) throw new Error("The project owner is not approved to deploy.");
    project = await setProjectStatus(project.id, {
      status: "deploying",
      error: null,
      buildLog: "",
      updatedAt: new Date().toISOString(),
      deploymentId,
      image,
      publicUrl: serviceUrl(project)
    });
    await rm(directory, { recursive: true, force: true });
    await mkdir(buildDir, { recursive: true, mode: 0o700 });
    appendBuildLog(project, `Cloning ${project.repo}\n`);
    await runCommand("git", ["clone", "--depth", "1", "--no-tags", project.repo, directory], {
      timeoutMs: 180000,
      onOutput: (text) => appendBuildLog(project, text)
    });
    await prepareBuildContext(project, directory);
    appendBuildLog(project, "\nBuilding container image…\n");
    await docker(["build", "--pull", "--tag", image, directory], {
      timeoutMs: 10 * 60 * 1000,
      onOutput: (text) => appendBuildLog(project, text)
    });
    await setProjectStatus(project.id, { buildLog: project.buildLog, updatedAt: new Date().toISOString() });

    if (!["approved", "active"].includes(userById(project.owner_id)?.status)) throw new Error("The project owner's access was revoked during deployment.");
    const network = await ensureNetwork(project);
    const volume = await ensurePersistentVolume(project);
    await docker(["rm", "--force", container]).catch((error) => {
      if (!/no such container|not found/i.test(error.message)) throw error;
    });
    const environmentFile = path.join(tmpdir(), `maxhosting-${randomUUID()}.env`);
    const environment = decryptEnvironment(project.environment);
    try {
      if (environment) await writeFile(environmentFile, `${environment}\n`, { flag: "w", mode: 0o600 });
      const result = await docker(dockerRunArguments(project, image, network, volume, environment ? environmentFile : null, user));
      const containerId = result.trim().split(/\s+/)[0];
      if (!/^[a-f0-9]{12,64}$/i.test(containerId)) throw new Error("Docker returned an invalid container identifier.");
      await setProjectStatus(project.id, {
        status: "starting",
        containerId,
        containerName: container,
        image,
        updatedAt: new Date().toISOString()
      });
      if (!["approved", "active"].includes(userById(project.owner_id)?.status)) {
        await docker(["stop", "--time", "5", container]).catch((stopError) => {
          if (!/not running|no such container|not found/i.test(stopError.message)) throw stopError;
        });
        throw new Error("The project owner's access was revoked during deployment.");
      }
      await rm(directory, { recursive: true, force: true });
      await setProjectStatus(project.id, {
        status: "running",
        containerId,
        containerName: container,
        autoSleepEnabled: effectiveQuotas(user).auto_sleep && project.type === "web",
        lastRequestAt: new Date().toISOString(),
        domainDisabled: false,
        image,
        error: null,
        buildLog: project.buildLog,
        updatedAt: new Date().toISOString(),
        publicUrl: serviceUrl(project)
      });
      updateBuild(buildId, "succeeded");
      auditEvent(user, "build.succeeded", user.id, { project_id: project.id, build_id: buildId });
      await saveProjects();
    } finally {
      await rm(environmentFile, { force: true });
    }
  } catch (error) {
    console.error(`Deployment failed for ${project.slug}:`, error);
    const current = projects.find((item) => item.id === projectId);
    if (current) {
      const ownerActive = ["approved", "active"].includes(userById(project.owner_id)?.status);
      await setProjectStatus(projectId, {
        status: ownerActive ? "failed" : "stopped",
        domainDisabled: ownerActive ? current.domainDisabled : current.type === "web",
        error: ownerActive ? "Deployment failed. Check the build output and server logs." : "Service stopped because the project owner's access was revoked.",
        buildLog: `${current.buildLog || ""}\n${error.message}`.slice(-maxLogChars),
        updatedAt: new Date().toISOString()
      });
    }
    updateBuild(buildId, "failed");
    auditEvent(user, "build.failed", user?.id || null, { project_id: project.id, build_id: buildId });
    await saveProjects();
    await rm(directory, { recursive: true, force: true }).catch((cleanupError) => console.error("Build cleanup failed:", cleanupError));
  } finally {
    deploymentJobs.delete(projectId);
  }
}

async function projectLogs(project) {
  if (project.containerName) {
    try {
      return await docker(["logs", "--tail", "200", project.containerName], { timeoutMs: 15000 });
    } catch (error) {
      return `${project.buildLog || ""}\n${error.message}`.slice(-maxLogChars);
    }
  }
  return project.buildLog || "";
}

async function removeProjectResources(project) {
  if (project.containerName) {
    await docker(["rm", "--force", project.containerName]).catch((error) => {
      if (!/no such container|not found/i.test(error.message)) throw error;
    });
  }
  const volume = `maxhosting_${project.slug}_data`;
  try {
    await docker(["volume", "inspect", volume]);
    await docker(["volume", "rm", volume]);
  } catch (error) {
    if (!/no such volume|not found/i.test(error.message)) throw error;
  }
  const network = projectNetwork(project);
  try {
    await docker(["network", "inspect", network]);
    if (project.type === "web") {
      await docker(["network", "disconnect", "--force", network, traefikContainer]).catch((error) => {
        if (!/not connected|no such container|not found/i.test(error.message)) throw error;
      });
    }
    await docker(["network", "rm", network]);
  } catch (error) {
    if (!/no such network|not found/i.test(error.message)) throw error;
  }
  if (project.image) {
    await docker(["image", "rm", "--force", project.image]).catch((error) => {
      if (!/no such image|not found/i.test(error.message)) throw error;
    });
  }
  await rm(path.join(buildDir, project.id), { recursive: true, force: true });
}

async function refreshProjectStatuses() {
  projects = await Promise.all(projects.map(async (project) => {
    if (!project.containerName || ["deploying", "sleeping", "stopped", "failed"].includes(project.status)) return project;
    try {
      const status = (await docker(["inspect", "--format", "{{.State.Status}}", project.containerName], { timeoutMs: 10000 })).trim();
      return { ...project, status: status === "running" ? "running" : status === "exited" ? "exited" : project.status };
    } catch {
      return project;
    }
  }));
}

async function stopUserServices(userId) {
  const owned = projects.filter((project) => project.owner_id === userId);
  for (const project of owned) {
    if (project.containerName) {
      await docker(["stop", "--time", "10", project.containerName]).catch((error) => {
        if (!/not running|no such container|not found/i.test(error.message)) throw error;
      });
    }
    await setProjectStatus(project.id, {
      status: "stopped",
      domainDisabled: true,
      error: "Service stopped because the account was banned.",
      updatedAt: new Date().toISOString()
    });
  }
}

function assertProjectAccess(user, project) {
  if (user.role !== "admin" && project.owner_id !== user.id) {
    throw Object.assign(new Error("Project not found."), { status: 404 });
  }
}

async function handleApi(request, response, url) {
  if (url.pathname === "/api/session" && request.method === "GET") {
    const active = getSession(request);
    sendJson(response, 200, { authenticated: Boolean(active), user: active ? publicUser(active.user) : null });
    return;
  }

  if (url.pathname === "/api/health" && request.method === "GET") {
    try {
      await docker(["info", "--format", "{{.ServerVersion}}"], { timeoutMs: 5000 });
      sendJson(response, 200, { healthy: true });
    } catch {
      sendJson(response, 200, { healthy: false });
    }
    return;
  }

  if (url.pathname === "/api/signup" && request.method === "POST") {
    requireSameOrigin(request);
    enforceLoginRateLimit(request);
    const body = await readJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw Object.assign(new Error("Request body must be an object."), { status: 400 });
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw Object.assign(new Error("Enter a valid email address."), { status: 400 });
    }
    if (!name || name.length > 80) throw Object.assign(new Error("Name must be between 1 and 80 characters."), { status: 400 });
    if (typeof body.password !== "string" || body.password.length < 16 || body.password.length > 1024) {
      throw Object.assign(new Error("Password must contain at least 16 characters."), { status: 400 });
    }
    if (users.some((user) => user.email === email)) throw Object.assign(new Error("An account with this email already exists."), { status: 409 });
    const credentials = await passwordRecord(body.password);
    const user = {
      id: randomUUID(),
      email,
      name,
      role: "user",
      status: "pending",
      plan_id: "free",
      overrides: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...credentials
    };
    users.push(user);
    auditEvent(user, "user.signup");
    await saveProjects();
    sendJson(response, 202, { status: user.status, message: "Your account is waiting for administrator approval." });
    return;
  }

  if (url.pathname === "/api/login" && request.method === "POST") {
    requireSameOrigin(request);
    enforceLoginRateLimit(request);
    const body = await readJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw Object.assign(new Error("Request body must be an object."), { status: 400 });
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const user = users.find((item) => item.email === email);
    if (!await verifyPassword(user, body.password)) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      throw Object.assign(new Error("Invalid password."), { status: 401 });
    }
    if (!["approved", "active"].includes(user.status)) {
      const stateMessages = {
        pending: "Your account is awaiting administrator approval.",
        rejected: "Your account request was rejected.",
        suspended: "Your account is suspended. Contact an administrator.",
        banned: "Your account is banned."
      };
      sendJson(response, 403, { error: stateMessages[user.status] || "This account cannot sign in.", state: user.status });
      return;
    }
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    sessions.push({
      token_hash: tokenHash,
      user_id: user.id,
      created_at: Date.now(),
      expires_at: Date.now() + cookieLifetimeMs
    });
    auditEvent(user, "session.created", user.id);
    await saveProjects();
    const secure = isProduction ? "; Secure" : "";
    sendJson(response, 200, { authenticated: true, user: publicUser(user), quotas: effectiveQuotas(user) }, {
      "Set-Cookie": `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${cookieLifetimeMs / 1000}${secure}`
    });
    return;
  }

  if (url.pathname === "/api/logout" && request.method === "POST") {
    requireSameOrigin(request);
    const active = getSession(request);
    if (active) {
      sessions = sessions.filter((session) => session.token_hash !== active.tokenHash);
      auditEvent(active.user, "session.revoked", active.user.id);
      await saveProjects();
    }
    sendJson(response, 200, { authenticated: false }, {
      "Set-Cookie": `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isProduction ? "; Secure" : ""}`
    });
    return;
  }

  if (url.pathname === "/api/me" && request.method === "GET") {
    const user = requireAuthentication(request);
    const storageByUser = await measureStorageByUser(projects.filter((project) => project.owner_id === user.id));
    sendJson(response, 200, {
      user: publicUser(user),
      quotas: effectiveQuotas(user),
      usage: usageForUser(user.id, storageByUser[user.id] || 0),
      plans
    });
    return;
  }

  if (url.pathname === "/api/admin/users" && request.method === "GET") {
    requireAdmin(request);
    const storageByUser = await measureStorageByUser();
    const result = users.map((user) => ({
      ...publicUser(user),
      quotas: effectiveQuotas(user),
      usage: usageForUser(user.id, storageByUser[user.id] || 0),
      active_sessions: sessionsForUser(user.id).filter((session) => session.expires_at > Date.now()).length
    }));
    sendJson(response, 200, { users: result, plans });
    return;
  }

  if (url.pathname === "/api/admin/plans" && request.method === "GET") {
    requireAdmin(request);
    sendJson(response, 200, { plans });
    return;
  }

  if (url.pathname === "/api/admin/audit" && request.method === "GET") {
    requireAdmin(request);
    sendJson(response, 200, { entries: auditLog.slice(-500).reverse() });
    return;
  }

  const adminUserMatch = url.pathname.match(/^\/api\/admin\/users\/([0-9a-f-]+)(?:\/(sessions\/revoke))?$/i);
  if (adminUserMatch && safeProjectId(adminUserMatch[1])) {
    const admin = requireAdmin(request);
    const target = userById(adminUserMatch[1]);
    if (!target) throw Object.assign(new Error("User not found."), { status: 404 });
    if (adminUserMatch[2] === "sessions/revoke" && request.method === "POST") {
      revokeSessions(target.id);
      auditEvent(admin, "user.sessions_revoked", target.id);
      await saveProjects();
      sendJson(response, 200, { revoked: true, user_id: target.id });
      return;
    }
    if (!adminUserMatch[2] && request.method === "PATCH") {
      if (target.role === "admin") throw Object.assign(new Error("The owner account cannot be changed here."), { status: 403 });
      const body = await readJson(request);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw Object.assign(new Error("Request body must be an object."), { status: 400 });
      const changes = {};
      if ("status" in body) {
        if (!["pending", "approved", "rejected", "suspended", "banned"].includes(body.status)) {
          throw Object.assign(new Error("Unsupported account state."), { status: 400 });
        }
        changes.status = body.status;
      }
      if ("plan_id" in body) {
        if (!plans.some((plan) => plan.id === body.plan_id)) throw Object.assign(new Error("Choose a valid plan."), { status: 400 });
        changes.plan_id = body.plan_id;
      }
      if ("overrides" in body) changes.overrides = validateOverrides(body.overrides);
      if (Object.keys(changes).length === 0) throw Object.assign(new Error("No supported user changes provided."), { status: 400 });
      const previous = {
        status: target.status,
        plan_id: target.plan_id,
        overrides: target.overrides || {}
      };
      Object.assign(target, changes, { updated_at: new Date().toISOString() });
      if (target.status !== "approved") revokeSessions(target.id);
      if ("status" in changes && changes.status !== previous.status) {
        auditEvent(admin, "user.state_changed", target.id, { from: previous.status, to: changes.status });
      }
      if ("plan_id" in changes && changes.plan_id !== previous.plan_id) {
        auditEvent(admin, "user.plan_changed", target.id, { from: previous.plan_id, to: changes.plan_id });
      }
      if ("overrides" in changes) {
        auditEvent(admin, "user.quotas_changed", target.id, { from: previous.overrides, to: target.overrides });
      }
      await saveProjects();
      if (changes.status === "banned") {
        await stopUserServices(target.id);
        auditEvent(admin, "user.services_disabled", target.id, { project_count: projects.filter((project) => project.owner_id === target.id).length });
        await saveProjects();
      }
      sendJson(response, 200, { user: publicUser(target), quotas: effectiveQuotas(target) });
      return;
    }
  }

  const user = requireAuthentication(request);
  if (!["GET", "HEAD"].includes(request.method)) requireSameOrigin(request);

  if (url.pathname === "/api/projects" && request.method === "GET") {
    await refreshProjectStatuses();
    await saveProjects();
    const visibleProjects = user.role === "admin" ? projects : projects.filter((project) => project.owner_id === user.id);
    sendJson(response, 200, { projects: visibleProjects.map(publicProject) });
    return;
  }

  if (url.pathname === "/api/projects" && request.method === "POST") {
    const body = await readJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw Object.assign(new Error("Request body must be an object."), { status: 400 });
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const repo = typeof body.repo === "string" ? publicRepositoryUrl(body.repo.trim()) : null;
    const type = body.type === "worker" ? "worker" : body.type === "web" ? "web" : null;
    const environment = validateEnvironment(body.env);
    const projectSlug = slugify(name);
    const internalPort = Number(body.port);
    const quota = effectiveQuotas(user);
    const ownedCount = projects.filter((project) => project.owner_id === user.id).length;
    if (quota.max_services !== null && ownedCount >= quota.max_services) {
      throw Object.assign(new Error(`Service quota reached (${quota.max_services}).`), { status: 429 });
    }
    if (!name || name.length > 48 || !/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(name)) {
      throw Object.assign(new Error("Project name must be 1–48 letters, numbers, spaces, dots, underscores, or hyphens."), { status: 400 });
    }
    if (!repo) throw Object.assign(new Error("Use a public GitHub repository URL, such as https://github.com/owner/repository."), { status: 400 });
    if (!type) throw Object.assign(new Error("Choose a supported service type."), { status: 400 });
    if (!projectSlug) throw Object.assign(new Error("Project name needs at least one English letter or number for its subdomain."), { status: 400 });
    if (projects.some((project) => project.slug === projectSlug)) throw Object.assign(new Error("A project with this name already exists."), { status: 409 });
    if (type === "web" && (!Number.isInteger(internalPort) || internalPort < 1 || internalPort > 65535)) {
      throw Object.assign(new Error("Container port must be a number between 1 and 65535."), { status: 400 });
    }
    const project = {
      id: randomUUID(),
      owner_id: user.id,
      name,
      slug: projectSlug,
      repo,
      type,
      port: type === "web" ? internalPort : null,
      environment: encryptEnvironment(environment),
      status: "deploying",
      publicUrl: type === "web" ? `https://${projectSlug}.${appDomain}` : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      buildLog: ""
    };
    projects.push(project);
    let build;
    try {
      build = await startBuild(user, project);
      auditEvent(user, "project.created", user.id, { project_id: project.id, project_name: project.name });
      await saveProjects();
    } catch (error) {
      projects = projects.filter((item) => item.id !== project.id);
      await saveProjects();
      throw error;
    }
    void deployProject(project.id, build.id);
    sendJson(response, 202, { project: publicProject(project) });
    return;
  }

  if (url.pathname.startsWith("/api/admin/")) {
    requireAdmin(request);
    sendJson(response, 404, { error: "Route not found." });
    return;
  }

  const match = url.pathname.match(/^\/api\/projects\/([0-9a-f-]+)(?:\/(logs|deploy|stop|start))?$/i);
  if (!match || !safeProjectId(match[1])) {
    sendJson(response, 404, { error: "Route not found." });
    return;
  }
  const [, id, action] = match;
  const project = projects.find((item) => item.id === id);
  if (!project) throw Object.assign(new Error("Project not found."), { status: 404 });
  assertProjectAccess(user, project);

  if (action === "logs" && request.method === "GET") {
    sendJson(response, 200, { logs: await projectLogs(project) });
    return;
  }
  if (action === "deploy" && request.method === "POST") {
    if (deploymentJobs.has(project.id)) throw Object.assign(new Error("This project is already deploying."), { status: 409 });
    const build = await startBuild(user, project);
    void deployProject(project.id, build.id);
    sendJson(response, 202, { project: publicProject({ ...project, status: "deploying" }) });
    return;
  }
  if (action === "stop" && request.method === "POST") {
    if (project.containerName) await docker(["stop", "--time", "10", project.containerName]);
    auditEvent(user, "project.stopped", project.owner_id, { project_id: project.id });
    const updated = await setProjectStatus(project.id, { status: "stopped", updatedAt: new Date().toISOString() });
    sendJson(response, 200, { project: publicProject(updated) });
    return;
  }
  if (action === "start" && request.method === "POST") {
    if (!project.containerName) {
      if (deploymentJobs.has(project.id)) throw Object.assign(new Error("This project is already deploying."), { status: 409 });
      const build = await startBuild(user, project);
      void deployProject(project.id, build.id);
      sendJson(response, 202, { project: publicProject({ ...project, status: "deploying" }) });
      return;
    }
    const owner = userById(project.owner_id);
    if (!owner || !["approved", "active"].includes(owner.status)) throw Object.assign(new Error("The project owner is not approved."), { status: 403 });
    await assertStorageQuota(owner);
    await docker(["start", project.containerName]);
    auditEvent(user, "project.started", project.owner_id, { project_id: project.id });
    const updated = await setProjectStatus(project.id, { status: "running", domainDisabled: false, lastRequestAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    sendJson(response, 200, { project: publicProject(updated) });
    return;
  }
  if (!action && request.method === "DELETE") {
    if (deploymentJobs.has(project.id)) throw Object.assign(new Error("Wait for the current deployment to finish before deleting this project."), { status: 409 });
    await removeProjectResources(project);
    projects = projects.filter((item) => item.id !== project.id);
    auditEvent(user, "project.deleted", project.owner_id, { project_id: project.id });
    await saveProjects();
    sendJson(response, 200, { deleted: true });
    return;
  }
  sendJson(response, 405, { error: "Method not allowed." }, { Allow: action ? "GET, POST" : "DELETE" });
}

async function handleRequest(request, response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  if (isProduction) response.setHeader("Strict-Transport-Security", "max-age=31536000");
  try {
    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
    if (await handleAppDomain(request, response, url)) return;
    if (url.pathname.startsWith("/api/")) {
      await handleApi(request, response, url);
      return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      sendJson(response, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
      return;
    }
    const file = staticFiles.get(url.pathname);
    if (!file) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
      response.end("Not found");
      return;
    }
    const content = await readFile(path.join(process.cwd(), file[0]));
    response.writeHead(200, {
      "Content-Type": file[1],
      "Cache-Control": file[0] === "index.html" ? "no-cache" : "public, max-age=300"
    });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch (error) {
    if (!response.headersSent) sendError(response, error);
    else response.destroy();
  }
}

async function start() {
  assertConfiguration();
  secretsKey = Buffer.from(secretsKeyText, "hex");
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  await mkdir(projectDir, { recursive: true, mode: 0o700 });
  await mkdir(buildDir, { recursive: true, mode: 0o700 });
  await loadProjects();
  await ensureOwnerAccount();
  const now = Date.now();
  sessions = sessions.filter((session) => session.expires_at > now);
  for (const build of builds) {
    if (build.status === "building") {
      build.status = "failed";
      build.finished_at = new Date().toISOString();
    }
  }
  projects = projects.map((project) => project.status === "deploying"
    ? { ...project, status: "failed", error: "Deployment was interrupted by a server restart.", updatedAt: new Date().toISOString() }
    : project);
  await saveProjects();
  const server = createServer(handleRequest);
  server.headersTimeout = 10000;
  server.requestTimeout = 30000;
  server.listen(port, "0.0.0.0", () => console.log(`Max Hosting dashboard listening on port ${port}.`));
  const sessionCleanup = setInterval(() => {
    const activeSessions = sessions.filter((session) => session.expires_at > Date.now());
    const changed = activeSessions.length !== sessions.length;
    sessions = activeSessions;
    for (const [address, attempt] of loginAttempts) if (attempt.resetAt <= Date.now()) loginAttempts.delete(address);
    if (changed) void saveProjects().catch((error) => console.error("Could not save expired session cleanup:", error));
  }, 60 * 1000);
  sessionCleanup.unref();
  let maintenanceRunning = false;
  let lastStorageCheck = Date.now();
  const maintenance = setInterval(async () => {
    if (maintenanceRunning) return;
    maintenanceRunning = true;
    try {
      await collectTraefikAccessLogs();
      await enforceIdleSleep();
      if (Date.now() - lastStorageCheck >= 5 * 60 * 1000) {
        await enforceStorageCaps();
        lastStorageCheck = Date.now();
      }
    } catch (error) {
      console.error("Hosting maintenance failed:", error);
    } finally {
      maintenanceRunning = false;
    }
  }, 10 * 1000);
  maintenance.unref();
  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
