import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { request as httpRequest } from "node:http";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "max-hosting-tests-"));
const dataDir = path.join(temporaryRoot, "data");
const fakeBin = path.join(temporaryRoot, "bin");
const buildRecords = path.join(temporaryRoot, "build-records");
const runRecords = path.join(temporaryRoot, "docker-run-records");
const accessLogsFile = path.join(temporaryRoot, "access-logs");
const adminPassword = "test-admin-password-keep-this-private";
const adminEmail = "owner@example.test";
const secretsKey = "1".repeat(64);
let serverProcess;
let origin;
let sessionCookie;
let adminCookie;

async function findPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).on("error", reject));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitForServer() {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${origin}/api/session`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Test server did not start in time.");
}

async function api(pathname, { method = "GET", body, cookie = sessionCookie, originHeader = origin } = {}) {
  const headers = {};
  if (originHeader) headers.Origin = originHeader;
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return fetch(`${origin}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

function requestAppHost(host) {
  const port = Number(new URL(origin).port);
  return new Promise((resolve, reject) => {
    const request = httpRequest({ hostname: "127.0.0.1", port, path: "/", headers: { host } }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    request.on("error", reject);
    request.end();
  });
}

before(async () => {
  await mkdir(fakeBin, { recursive: true });
  const fakeDocker = `#!/bin/sh
case "$1" in
  info) echo "29.0.0"; exit 0 ;;
  build)
    last=""
    for arg in "$@"; do last="$arg"; done
    cat "$last/Dockerfile" >> "${buildRecords}"
    echo "--build-end--" >> "${buildRecords}"
    echo "Build complete"
    exit 0
    ;;
  network)
    if [ "$2" = "inspect" ]; then echo "network not found" >&2; exit 1; fi
    echo "network-id"
    exit 0
    ;;
  volume)
    if [ "$2" = "inspect" ]; then echo "no such volume" >&2; exit 1; fi
    echo "volume-id"
    exit 0
    ;;
  rm) echo "No such container" >&2; exit 1 ;;
  run) echo "$*" >> "${runRecords}"; echo "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"; exit 0 ;;
  inspect) echo "running"; exit 0 ;;
  logs)
    if [ "$2" = "--since" ] && [ -f "${accessLogsFile}" ]; then cat "${accessLogsFile}"; else echo "fixture runtime log"; fi
    exit 0
    ;;
  stop|start) echo "maxhosting-project"; exit 0 ;;
  image) echo "removed"; exit 0 ;;
  *) echo "unexpected docker command: $*" >&2; exit 1 ;;
esac
`;
  const fakeGit = `#!/bin/sh
if [ "$1" != "clone" ]; then exit 1; fi
mkdir -p "$6"
if [ "$5" = "https://github.com/acme/node-bot.git" ]; then
  printf '{"name":"test-bot","scripts":{"start":"node main.js"}}\\n' > "$6/package.json"
  printf 'console.log("bot started")\\n' > "$6/main.js"
else
  printf '<!doctype html><title>Fixture</title>\\n' > "$6/index.html"
fi
`;
  await writeFile(path.join(fakeBin, "docker"), fakeDocker, { mode: 0o700 });
  await writeFile(path.join(fakeBin, "git"), fakeGit, { mode: 0o700 });
  await chmod(path.join(fakeBin, "docker"), 0o700);
  await chmod(path.join(fakeBin, "git"), 0o700);
  const port = await findPort();
  origin = `http://127.0.0.1:${port}`;
  serverProcess = spawn(process.execPath, ["server.js"], {
    cwd: root,
    env: {
      ...process.env,
      PATH: `${fakeBin}:${process.env.PATH}`,
      PORT: String(port),
      DATA_DIR: dataDir,
      ADMIN_EMAIL: adminEmail,
      ADMIN_PASSWORD: adminPassword,
      SECRETS_KEY: secretsKey,
      APP_DOMAIN: "apps.example.test",
      DASHBOARD_DOMAIN: "hosting.example.test",
      TRAEFIK_CONTAINER: "maxhosting-traefik"
    },
    stdio: "ignore"
  });
  await waitForServer();
});

after(async () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill("SIGTERM");
    await new Promise((resolve) => serverProcess.once("exit", resolve));
  }
  await rm(temporaryRoot, { recursive: true, force: true });
});

test("protects the API with same-origin admin sessions", async () => {
  const unauthenticated = await api("/api/projects", { cookie: "" });
  assert.equal(unauthenticated.status, 401);

  const crossOrigin = await api("/api/login", {
    method: "POST",
    body: { email: adminEmail, password: adminPassword },
    cookie: "",
    originHeader: "https://attacker.example"
  });
  assert.equal(crossOrigin.status, 403);

  const login = await api("/api/login", { method: "POST", body: { email: adminEmail, password: adminPassword }, cookie: "" });
  assert.equal(login.status, 200);
  const loginResult = await login.json();
  assert.equal("password_hash" in loginResult.user, false);
  assert.equal("password_salt" in loginResult.user, false);
  adminCookie = login.headers.get("set-cookie").split(";")[0];
  sessionCookie = adminCookie;

  const projectList = await api("/api/projects");
  assert.equal(projectList.status, 200);
  assert.deepEqual((await projectList.json()).projects, []);
});

test("rejects unsupported repositories and malformed environment variables", async () => {
  const invalidRepo = await api("/api/projects", {
    method: "POST",
    body: { name: "Bad URL", repo: "https://example.com/acme/repo", type: "web", port: 8080 }
  });
  assert.equal(invalidRepo.status, 400);

  const duplicateEnvironment = await api("/api/projects", {
    method: "POST",
    body: {
      name: "Duplicate Env",
      repo: "https://github.com/acme/repo",
      type: "worker",
      env: "BOT_TOKEN=first\nBOT_TOKEN=second"
    }
  });
  assert.equal(duplicateEnvironment.status, 400);

  const unsupported = await api("/api/projects", {
    method: "POST",
    body: { name: "Unsupported Bot", repo: "https://github.com/acme/unsupported", type: "worker" }
  });
  assert.equal(unsupported.status, 202);
  const { project: unsupportedProject } = await unsupported.json();
  let project;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const response = await api("/api/projects");
    project = (await response.json()).projects.find((item) => item.id === unsupportedProject.id);
    if (project?.status === "failed") break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(project.status, "failed");
  const deleted = await api(`/api/projects/${project.id}`, { method: "DELETE" });
  assert.equal(deleted.status, 200);
});

test("auto-detects common runtimes, encrypts secrets, and exposes service controls", async () => {
  const created = await api("/api/projects", {
    method: "POST",
    body: {
      name: "Node Bot",
      repo: "https://github.com/acme/node-bot",
      type: "worker",
      env: "BOT_TOKEN=do-not-store-plaintext"
    }
  });
  assert.equal(created.status, 202);
  const { project: createdProject } = await created.json();

  let project;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const response = await api("/api/projects");
    project = (await response.json()).projects[0];
    if (project?.status === "running" || project?.status === "failed") break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(project.id, createdProject.id);
  assert.equal(project.status, "running");
  assert.equal(project.publicUrl, null);
  assert.equal("environment" in project, false);

  const persisted = await readFile(path.join(dataDir, "platform.json"), "utf8");
  assert.equal(persisted.includes("do-not-store-plaintext"), false);
  assert.match(persisted, /"environment": \{/);

  const generatedDockerfiles = await readFile(buildRecords, "utf8");
  assert.match(generatedDockerfiles, /FROM node:22-alpine/);
  assert.match(generatedDockerfiles, /npm install/);
  const dockerRuns = await readFile(runRecords, "utf8");
  assert.match(dockerRuns, /--memory 512m --cpus 1/);

  const logs = await api(`/api/projects/${project.id}/logs`);
  assert.equal((await logs.json()).logs.trim(), "fixture runtime log");

  const stopped = await api(`/api/projects/${project.id}/stop`, { method: "POST", body: {} });
  assert.equal(stopped.status, 200);
  assert.equal((await stopped.json()).project.status, "stopped");
  const started = await api(`/api/projects/${project.id}/start`, { method: "POST", body: {} });
  assert.equal(started.status, 200);
  assert.equal((await started.json()).project.status, "running");
});

test("automatically serves a static repository through the web runtime", async () => {
  const created = await api("/api/projects", {
    method: "POST",
    body: { name: "Static Demo", repo: "https://github.com/acme/static-demo", type: "web", port: 8080 }
  });
  assert.equal(created.status, 202);
  const { project: createdProject } = await created.json();

  let project;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const response = await api("/api/projects");
    project = (await response.json()).projects.find((item) => item.id === createdProject.id);
    if (project?.status === "running" || project?.status === "failed") break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(project.status, "running");
  assert.equal(project.publicUrl, "https://static-demo.apps.example.test");
  const generatedDockerfiles = await readFile(buildRecords, "utf8");
  assert.match(generatedDockerfiles, /FROM nginx:alpine/);
  const dockerRuns = await readFile(runRecords, "utf8");
  assert.match(dockerRuns, /--memory 512m --cpus 1/);
});

test("approves accounts, enforces quota overrides, revokes sessions, and shuts down banned services", async () => {
  const userEmail = "developer@example.test";
  const userPassword = "test-user-password-long-enough";
  const signup = await api("/api/signup", {
    method: "POST",
    cookie: "",
    body: { name: "Developer", email: userEmail, password: userPassword }
  });
  assert.equal(signup.status, 202);
  assert.equal((await signup.json()).status, "pending");

  const pendingLogin = await api("/api/login", {
    method: "POST",
    cookie: "",
    body: { email: userEmail, password: userPassword }
  });
  assert.equal(pendingLogin.status, 403);
  assert.equal((await pendingLogin.json()).state, "pending");

  const pendingUsers = await api("/api/admin/users", { cookie: adminCookie });
  assert.equal(pendingUsers.status, 200);
  const newUser = (await pendingUsers.json()).users.find((user) => user.email === userEmail);
  assert.ok(newUser);
  assert.equal("password_hash" in newUser, false);
  assert.equal("password_salt" in newUser, false);
  assert.equal(newUser.status, "pending");

  const approval = await api(`/api/admin/users/${newUser.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: {
      status: "approved",
      plan_id: "builder",
      overrides: { max_services: 0, expires_at: new Date(Date.now() + 60_000).toISOString() }
    }
  });
  assert.equal(approval.status, 200);

  const userLogin = await api("/api/login", {
    method: "POST",
    cookie: "",
    body: { email: userEmail, password: userPassword }
  });
  assert.equal(userLogin.status, 200);
  let userCookie = userLogin.headers.get("set-cookie").split(";")[0];
  assert.equal((await api("/api/admin/users", { cookie: userCookie })).status, 403);
  const overQuota = await api("/api/projects", {
    method: "POST",
    cookie: userCookie,
    body: { name: "Blocked Project", repo: "https://github.com/acme/blocked", type: "worker" }
  });
  assert.equal(overQuota.status, 429);

  const removeOverride = await api(`/api/admin/users/${newUser.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { plan_id: "free", overrides: {} }
  });
  assert.equal(removeOverride.status, 200);
  const created = await api("/api/projects", {
    method: "POST",
    cookie: userCookie,
    body: { name: "User Web", repo: "https://github.com/acme/user-web", type: "web", port: 8080 }
  });
  assert.equal(created.status, 202);
  const { project: createdProject } = await created.json();

  let project;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const response = await api("/api/projects", { cookie: userCookie });
    project = (await response.json()).projects.find((item) => item.id === createdProject.id);
    if (project?.status === "running" || project?.status === "failed") break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(project.status, "running");
  const dockerRuns = await readFile(runRecords, "utf8");
  assert.match(dockerRuns, /--memory 512m --cpus 0\.5/);

  await writeFile(accessLogsFile, `2020-01-01T00:00:00Z {"RequestHost":"user-web.apps.example.test","StartUTC":"2020-01-01T00:00:00Z","DownstreamContentSize":5}\n`);
  const sleepDeadline = Date.now() + 25000;
  while (Date.now() < sleepDeadline) {
    const response = await api("/api/projects", { cookie: userCookie });
    project = (await response.json()).projects.find((item) => item.id === createdProject.id);
    if (project?.status === "sleeping") break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.equal(project.status, "sleeping");
  await writeFile(accessLogsFile, "");
  const wakeResponse = await requestAppHost("user-web.apps.example.test");
  assert.equal(wakeResponse.status, 503);
  assert.match(wakeResponse.body, /Waking your service/);
  const awakeProjects = await api("/api/projects", { cookie: userCookie });
  project = (await awakeProjects.json()).projects.find((item) => item.id === createdProject.id);
  assert.equal(project.status, "running");

  const bandwidthLimit = await api(`/api/admin/users/${newUser.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { overrides: { bandwidth_gb: 0 } }
  });
  assert.equal(bandwidthLimit.status, 200);
  const requestTime = new Date().toISOString();
  await writeFile(accessLogsFile, `${requestTime} {"RequestHost":"user-web.apps.example.test","StartUTC":"${requestTime}","DownstreamContentSize":5}\n`);
  const bandwidthDeadline = Date.now() + 15000;
  while (Date.now() < bandwidthDeadline) {
    const response = await api("/api/projects", { cookie: userCookie });
    project = (await response.json()).projects.find((item) => item.id === createdProject.id);
    if (project?.domainDisabled) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.equal(project.domainDisabled, true);
  assert.equal(project.status, "stopped");
  await writeFile(accessLogsFile, "");

  const revoked = await api(`/api/admin/users/${newUser.id}/sessions/revoke`, {
    method: "POST",
    cookie: adminCookie,
    body: {}
  });
  assert.equal(revoked.status, 200);
  assert.equal((await api("/api/me", { cookie: userCookie })).status, 401);

  const reLogin = await api("/api/login", {
    method: "POST",
    cookie: "",
    body: { email: userEmail, password: userPassword }
  });
  userCookie = reLogin.headers.get("set-cookie").split(";")[0];
  const banned = await api(`/api/admin/users/${newUser.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { status: "banned" }
  });
  assert.equal(banned.status, 200);
  assert.equal((await api("/api/projects", { cookie: userCookie })).status, 401);
  const bannedLogin = await api("/api/login", {
    method: "POST",
    cookie: "",
    body: { email: userEmail, password: userPassword }
  });
  assert.equal(bannedLogin.status, 403);
  assert.equal((await bannedLogin.json()).state, "banned");

  const adminProjects = await api("/api/projects", { cookie: adminCookie });
  const bannedProject = (await adminProjects.json()).projects.find((item) => item.id === project.id);
  assert.equal(bannedProject.status, "stopped");
  assert.equal(bannedProject.domainDisabled, true);

  const audit = await api("/api/admin/audit", { cookie: adminCookie });
  const actions = (await audit.json()).entries.map((entry) => entry.action);
  assert.ok(actions.includes("user.signup"));
  assert.ok(actions.includes("user.plan_changed"));
  assert.ok(actions.includes("user.quotas_changed"));
  assert.ok(actions.includes("user.sessions_revoked"));
  assert.ok(actions.includes("user.state_changed"));
  assert.ok(actions.includes("user.services_disabled"));
});
