const translations = {
  en: {
    navProjects: "Projects", navEnvironments: "Environments", navUsage: "Usage", navAdmin: "Admin", workspace: "WORKSPACE",
    settings: "Settings", help: "Help & support", freePlan: "Self-hosted", planDescription: "Your services run on your own server.",
    viewUsage: "View usage", owner: "Workspace owner", workspaceBreadcrumb: "My workspace", projectsBreadcrumb: "Projects",
    docs: "Docs", platformOnline: "PLATFORM ONLINE", projectsTitle: "Projects",
    projectsSubtitle: "Deploy, monitor, and manage your apps in one place.", newProject: "New project",
    activeServices: "Active services", runningNow: "Running now", totalProjects: "Total projects", allServices: "Across all services",
    serverStatus: "Server status", healthy: "Healthy", serverOffline: "Unavailable", selfHosted: "Self-hosted instance", yourProjects: "Your projects",
    projectsHelp: "Services deployed to your server.", searchProjects: "Search projects...", colName: "NAME",
    colType: "TYPE", colStatus: "STATUS", colUrl: "URL", colUpdated: "LAST DEPLOYED",
    emptyTitle: "Nothing deployed yet", emptyDescription: "Create a project from a public GitHub repository to get started.",
    createFirst: "Create your first project", loading: "Loading projects…", footerNote: "Built for builders. Hosted by you.",
    statusPage: "System status", connecting: "Connecting to your server…", secureConsole: "SECURE CONSOLE",
    welcomeBack: "Welcome back", loginDescription: "Sign in to manage your hosting workspace.",
    adminPassword: "Admin password", signIn: "Sign in", signOut: "Sign out", privateServer: "Private server access",
    backendRequired: "BACKEND REQUIRED", notConnected: "Hosting control plane is not connected",
    backendDescription: "This dashboard needs the Docker-based server runtime. Start it with Docker Compose on your VPS, then open the configured dashboard domain.",
    deployService: "DEPLOY SERVICE", projectName: "Project name", githubRepo: "GitHub repository URL",
    publicRepoOnly: "Public repositories only. Add a Dockerfile for custom runtimes.", serviceType: "Service type",
    environmentVariables: "Environment variables", environmentPlaceholder: "BOT_TOKEN=your-secret-token\nNODE_ENV=production",
    environmentHelp: "Optional. One KEY=value per line. Values are encrypted in the project database.",
    webService: "Web service", workerBot: "Worker / bot", containerPort: "Container port",
    portHelp: "The port your app listens on inside its container.",
    deployNote: "Deployments run in isolated containers with CPU and memory limits. Your dashboard is protected by an admin password.",
    cancel: "Cancel", deployProject: "Deploy project", serviceDetails: "SERVICE DETAILS", runtimeLogs: "Runtime logs",
    refresh: "Refresh", delete: "Delete", stop: "Stop", start: "Start", redeploy: "Redeploy",
    typeWeb: "Web service", typeWorker: "Worker / bot", statusRunning: "Running", statusStopped: "Stopped",
    statusDeploying: "Deploying", statusStarting: "Starting", statusSleeping: "Sleeping", statusFailed: "Failed", statusExited: "Exited", statusUnknown: "Unknown",
    never: "Not deployed", urlPending: "Available after deploy", labelRepository: "Repository",
    labelType: "Type", labelAddress: "Address", copied: "Copied", projectCreated: "Deployment started",
    projectDeleted: "Project deleted", projectStopped: "Project stopped", projectStarted: "Project started",
    projectRedeploying: "Redeployment started", noLogs: "No logs available yet.", logError: "Unable to load runtime logs.",
    confirmDelete: "Delete this project and its persistent data? This cannot be undone.",
    genericError: "Something went wrong. Please try again.", invalidLogin: "Invalid password. Try again.",
    noSearchResults: "No projects match your search.", loginBusy: "Signing in…", deployBusy: "Starting deployment…",
    deployRequired: "Enter a project name and a valid public GitHub repository URL.",
    apiUnavailable: "The server API is unavailable.", lastDeployed: "Last deployed",
    currentPlan: "Current plan", serviceUsage: "Services", buildUsage: "Builds this month",
    storageUsage: "Persistent storage", bandwidthUsage: "Bandwidth this month",
    emailAddress: "Email address", password: "Password", createAccount: "Create an account",
    fullName: "Full name", approvalNote: "New accounts need administrator approval before they can sign in.",
    requestAccess: "Request access", backToSignIn: "Back to sign in", requestSubmitted: "Account request submitted. Sign in after an administrator approves it.",
    adminTitle: "Account administration", adminSubtitle: "Review access, assign plans, manage quotas, and inspect audit activity.",
    auditLog: "Audit log", noUsers: "No user accounts found.", noAudit: "No audit activity yet.",
    accountState: "Account state", plan: "Plan", maxServices: "Max services", monthlyBuilds: "Monthly builds",
    storageGb: "Storage (GB)", bandwidthGb: "Bandwidth (GB)", ramMb: "RAM (MB)", cpuCores: "CPU cores",
    overrideExpiry: "Override expires", setUnlimited: "Unlimited",
    saveChanges: "Save changes", revokeSessions: "Revoke sessions", sessionsRevoked: "Active sessions revoked.",
    changesSaved: "Account changes saved.", unlimited: "Unlimited", defaultQuota: "Plan default",
    usageSummary: "Usage", accountApproved: "Approved", accountPending: "Pending", accountRejected: "Rejected",
    accountSuspended: "Suspended", accountBanned: "Banned", admin: "Admin", user: "User",
    quotaEditHelp: "Leave a quota blank to use the selected plan. Use an expiry to make all overrides temporary."
  },
  bn: {
    navProjects: "প্রজেক্ট", navEnvironments: "এনভায়রনমেন্ট", navUsage: "ব্যবহার", navAdmin: "অ্যাডমিন", workspace: "ওয়ার্কস্পেস",
    settings: "সেটিংস", help: "সহায়তা", freePlan: "নিজস্ব সার্ভার", planDescription: "আপনার সার্ভিসগুলো নিজস্ব সার্ভারে চলছে।",
    viewUsage: "ব্যবহার দেখুন", owner: "ওয়ার্কস্পেস মালিক", workspaceBreadcrumb: "আমার ওয়ার্কস্পেস", projectsBreadcrumb: "প্রজেক্ট",
    docs: "ডকস", platformOnline: "প্ল্যাটফর্ম চালু", projectsTitle: "প্রজেক্ট",
    projectsSubtitle: "এক জায়গা থেকে অ্যাপ ডেপ্লয়, মনিটর এবং পরিচালনা করুন।", newProject: "নতুন প্রজেক্ট",
    activeServices: "চালু সার্ভিস", runningNow: "এখন চলছে", totalProjects: "মোট প্রজেক্ট", allServices: "সব সার্ভিস মিলিয়ে",
    serverStatus: "সার্ভার অবস্থা", healthy: "সুস্থ", serverOffline: "অপ্রাপ্য", selfHosted: "নিজস্ব সার্ভার", yourProjects: "আপনার প্রজেক্ট",
    projectsHelp: "আপনার সার্ভারে ডেপ্লয় করা সার্ভিস।", searchProjects: "প্রজেক্ট খুঁজুন...", colName: "নাম",
    colType: "ধরন", colStatus: "অবস্থা", colUrl: "লিংক", colUpdated: "সর্বশেষ ডেপ্লয়",
    emptyTitle: "এখনো কিছু ডেপ্লয় করা হয়নি", emptyDescription: "শুরু করতে একটি পাবলিক GitHub repository থেকে প্রজেক্ট তৈরি করুন।",
    createFirst: "প্রথম প্রজেক্ট তৈরি করুন", loading: "প্রজেক্ট লোড হচ্ছে…", footerNote: "নির্মাতাদের জন্য। হোস্টিং আপনার সার্ভারে।",
    statusPage: "সিস্টেম অবস্থা", connecting: "সার্ভারে সংযোগ হচ্ছে…", secureConsole: "নিরাপদ কনসোল",
    welcomeBack: "আবার স্বাগতম", loginDescription: "হোস্টিং ওয়ার্কস্পেস পরিচালনা করতে সাইন ইন করুন।",
    adminPassword: "অ্যাডমিন পাসওয়ার্ড", signIn: "সাইন ইন", signOut: "সাইন আউট", privateServer: "ব্যক্তিগত সার্ভার অ্যাক্সেস",
    backendRequired: "ব্যাকএন্ড প্রয়োজন", notConnected: "হোস্টিং কন্ট্রোল প্লেন সংযুক্ত নয়",
    backendDescription: "এই ড্যাশবোর্ডের জন্য Docker-ভিত্তিক সার্ভার runtime দরকার। VPS-এ Docker Compose দিয়ে চালু করে নির্ধারিত dashboard domain খুলুন।",
    deployService: "সার্ভিস ডেপ্লয়", projectName: "প্রজেক্টের নাম", githubRepo: "GitHub repository URL",
    publicRepoOnly: "শুধু পাবলিক repository। নিজস্ব runtime-এর জন্য Dockerfile যোগ করুন।", serviceType: "সার্ভিসের ধরন",
    environmentVariables: "Environment variables", environmentPlaceholder: "BOT_TOKEN=your-secret-token\nNODE_ENV=production",
    environmentHelp: "ঐচ্ছিক। প্রতি লাইনে একটি KEY=value দিন। মানগুলো project database-এ encrypted থাকে।",
    webService: "ওয়েব সার্ভিস", workerBot: "Worker / bot", containerPort: "Container port",
    portHelp: "কনটেইনারের ভেতরে আপনার অ্যাপ যে port-এ শোনে।",
    deployNote: "ডেপ্লয়মেন্ট CPU ও মেমোরি সীমাসহ আলাদা কনটেইনারে চলে। ড্যাশবোর্ড অ্যাডমিন পাসওয়ার্ডে সুরক্ষিত।",
    cancel: "বাতিল", deployProject: "প্রজেক্ট ডেপ্লয়", serviceDetails: "সার্ভিসের বিবরণ", runtimeLogs: "Runtime logs",
    refresh: "রিফ্রেশ", delete: "মুছুন", stop: "বন্ধ করুন", start: "চালু করুন", redeploy: "আবার ডেপ্লয়",
    typeWeb: "ওয়েব সার্ভিস", typeWorker: "Worker / bot", statusRunning: "চলছে", statusStopped: "বন্ধ",
    statusDeploying: "ডেপ্লয় হচ্ছে", statusStarting: "চালু হচ্ছে", statusSleeping: "স্লিপিং", statusFailed: "ব্যর্থ", statusExited: "বন্ধ হয়েছে", statusUnknown: "অজানা",
    never: "ডেপ্লয় করা হয়নি", urlPending: "ডেপ্লয়ের পর পাওয়া যাবে", labelRepository: "Repository",
    labelType: "ধরন", labelAddress: "ঠিকানা", copied: "কপি হয়েছে", projectCreated: "ডেপ্লয়মেন্ট শুরু হয়েছে",
    projectDeleted: "প্রজেক্ট মুছে ফেলা হয়েছে", projectStopped: "প্রজেক্ট বন্ধ হয়েছে", projectStarted: "প্রজেক্ট চালু হয়েছে",
    projectRedeploying: "পুনরায় ডেপ্লয় শুরু হয়েছে", noLogs: "এখনো কোনো লগ নেই।", logError: "Runtime logs লোড করা যায়নি।",
    confirmDelete: "এই প্রজেক্ট ও এর সংরক্ষিত ডেটা মুছবেন? এটি আর ফেরত আনা যাবে না।",
    genericError: "সমস্যা হয়েছে। আবার চেষ্টা করুন।", invalidLogin: "পাসওয়ার্ডটি সঠিক নয়। আবার চেষ্টা করুন।",
    noSearchResults: "আপনার খোঁজার সঙ্গে কোনো প্রজেক্ট মেলেনি।", loginBusy: "সাইন ইন হচ্ছে…", deployBusy: "ডেপ্লয়মেন্ট শুরু হচ্ছে…",
    deployRequired: "প্রজেক্টের নাম ও একটি বৈধ পাবলিক GitHub repository URL দিন।",
    apiUnavailable: "সার্ভার API পাওয়া যাচ্ছে না।", lastDeployed: "সর্বশেষ ডেপ্লয়",
    currentPlan: "বর্তমান প্ল্যান", serviceUsage: "সার্ভিস", buildUsage: "এই মাসের বিল্ড",
    storageUsage: "সংরক্ষিত স্টোরেজ", bandwidthUsage: "এই মাসের ব্যান্ডউইথ",
    emailAddress: "ইমেইল ঠিকানা", password: "পাসওয়ার্ড", createAccount: "অ্যাকাউন্ট তৈরি করুন",
    fullName: "পুরো নাম", approvalNote: "সাইন ইন করার আগে নতুন অ্যাকাউন্ট অ্যাডমিনের অনুমোদন পেতে হবে।",
    requestAccess: "অ্যাক্সেসের অনুরোধ", backToSignIn: "সাইন ইন-এ ফিরুন", requestSubmitted: "অ্যাকাউন্টের অনুরোধ পাঠানো হয়েছে। অ্যাডমিন অনুমোদনের পর সাইন ইন করুন।",
    adminTitle: "অ্যাকাউন্ট পরিচালনা", adminSubtitle: "অ্যাক্সেস পর্যালোচনা, প্ল্যান ও কোটা নির্ধারণ এবং অডিট কার্যক্রম দেখুন।",
    auditLog: "অডিট লগ", noUsers: "কোনো ব্যবহারকারী অ্যাকাউন্ট পাওয়া যায়নি।", noAudit: "এখনো কোনো অডিট কার্যক্রম নেই।",
    accountState: "অ্যাকাউন্ট অবস্থা", plan: "প্ল্যান", maxServices: "সর্বোচ্চ সার্ভিস", monthlyBuilds: "মাসিক বিল্ড",
    storageGb: "স্টোরেজ (GB)", bandwidthGb: "ব্যান্ডউইথ (GB)", ramMb: "র‍্যাম (MB)", cpuCores: "CPU কোর",
    overrideExpiry: "ওভাররাইডের মেয়াদ", setUnlimited: "সীমাহীন",
    saveChanges: "পরিবর্তন সংরক্ষণ", revokeSessions: "সেশন বাতিল", sessionsRevoked: "সক্রিয় সেশন বাতিল হয়েছে।",
    changesSaved: "অ্যাকাউন্টের পরিবর্তন সংরক্ষিত হয়েছে।", unlimited: "সীমাহীন", defaultQuota: "প্ল্যানের ডিফল্ট",
    usageSummary: "ব্যবহার", accountApproved: "অনুমোদিত", accountPending: "অপেক্ষমাণ", accountRejected: "প্রত্যাখ্যাত",
    accountSuspended: "স্থগিত", accountBanned: "নিষিদ্ধ", admin: "অ্যাডমিন", user: "ব্যবহারকারী",
    quotaEditHelp: "নির্বাচিত প্ল্যান ব্যবহার করতে কোটা ফাঁকা রাখুন। সব ওভাররাইডের মেয়াদ সীমিত করতে expiry দিন।"
  }
};

const state = {
  language: localStorage.getItem("max-hosting-language") === "bn" ? "bn" : "en",
  projects: [],
  user: null,
  quotas: null,
  usage: null,
  plans: [],
  activeView: "projects",
  selectedProject: null,
  refreshTimer: null
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const t = (key) => translations[state.language][key] || translations.en[key] || key;

function applyLanguage() {
  document.documentElement.lang = state.language;
  $("#language-select").value = state.language;
  $$("[data-i18n]").forEach((element) => { element.textContent = t(element.dataset.i18n); });
  $$("[data-i18n-placeholder]").forEach((element) => { element.placeholder = t(element.dataset.i18nPlaceholder); });
  renderProjects();
  if (state.selectedProject) renderDetails(state.selectedProject);
  if (state.activeView === "admin") void loadAdmin();
}

function setScreen(screenId) {
  ["loading-screen", "login-screen", "backend-unavailable"].forEach((id) => {
    $(`#${id}`).hidden = id !== screenId;
  });
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const type = response.headers.get("content-type") || "";
  const result = type.includes("application/json") ? await response.json() : {};
  if (!response.ok) {
    if (response.status === 401 && state.user) {
      clearInterval(state.refreshTimer);
      state.user = null;
      state.quotas = null;
      state.usage = null;
      setScreen("login-screen");
    }
    throw new Error(result.error || t("genericError"));
  }
  return result;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("visible"), 3200);
}

function formatDate(value) {
  if (!value) return t("never");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return t("never");
  return new Intl.DateTimeFormat(state.language === "bn" ? "bn-BD" : "en", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function statusKey(status) {
  return ({
    running: "statusRunning", stopped: "statusStopped", deploying: "statusDeploying",
    starting: "statusStarting", sleeping: "statusSleeping", failed: "statusFailed", exited: "statusExited"
  })[status] || "statusUnknown";
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 GB";
  const gb = bytes / 1024 ** 3;
  return `${gb < 0.1 ? gb.toFixed(2) : gb.toFixed(1)} GB`;
}

function quotaDisplay(used, limit, unit = "") {
  const limitLabel = limit === null || limit === undefined ? t("unlimited") : `${limit}${unit}`;
  return `${used}${unit} / ${limitLabel}`;
}

function renderAccount() {
  if (!state.user) return;
  const name = state.user.name || state.user.email;
  $("#profile-name").textContent = name;
  $("#profile-email").textContent = state.user.email;
  $("#profile-avatar").textContent = name.slice(0, 1).toUpperCase();
  $("#logout").textContent = name.slice(0, 1).toUpperCase();
  const plan = state.plans.find((item) => item.id === state.quotas?.plan_id);
  const planName = state.user.role === "admin" ? t("admin") : plan?.name || "Free";
  $("#plan-label").textContent = `${planName}${state.user.role === "admin" ? ` · ${t("unlimited")}` : ""}`;
  $("#usage-plan").textContent = planName;
  $("#usage-services").textContent = quotaDisplay(state.usage?.services || 0, state.quotas?.max_services);
  $("#usage-builds").textContent = quotaDisplay(state.usage?.monthly_builds || 0, state.quotas?.monthly_builds);
  $("#usage-storage").textContent = quotaDisplay(formatBytes(state.usage?.storage_bytes || 0), state.quotas?.storage_gb, " GB");
  $("#usage-bandwidth").textContent = quotaDisplay(formatBytes(state.usage?.bandwidth_bytes || 0), state.quotas?.bandwidth_gb, " GB");
  $("#admin-nav").hidden = state.user.role !== "admin";
  if (state.activeView === "admin" && state.user.role !== "admin") setView("projects");
  renderProjects();
}

async function loadAccount() {
  const result = await request("/api/me");
  state.user = result.user;
  state.quotas = result.quotas;
  state.usage = result.usage;
  state.plans = result.plans || state.plans;
  renderAccount();
}

function setView(view) {
  state.activeView = view === "admin" && state.user?.role === "admin" ? "admin" : "projects";
  const adminView = state.activeView === "admin";
  $("#admin-panel").hidden = !adminView;
  $("#projects").hidden = adminView;
  $("#metric-grid").hidden = adminView;
  $("#usage-summary").hidden = adminView;
  const heading = $(".page-heading h1");
  const subtitle = $(".page-heading p");
  heading.textContent = t(adminView ? "adminTitle" : "projectsTitle");
  subtitle.textContent = t(adminView ? "adminSubtitle" : "projectsSubtitle");
  $("#open-deploy").hidden = adminView;
  $$(".side-nav .side-link").forEach((link) => link.classList.toggle("selected", link.id === "admin-nav" ? adminView : link.getAttribute("href") === "#projects" && !adminView));
  if (adminView) void loadAdmin();
}

function addField(parent, labelText, control) {
  const label = document.createElement("label");
  label.className = "admin-field";
  const caption = document.createElement("span");
  caption.textContent = labelText;
  label.append(caption, control);
  parent.append(label);
}

function makeSelect(options, value) {
  const select = document.createElement("select");
  for (const [optionValue, label] of options) {
    const option = document.createElement("option");
    option.value = optionValue;
    option.textContent = label;
    select.append(option);
  }
  select.value = value;
  return select;
}

function userCard(user) {
  const card = document.createElement("article");
  card.className = "user-card";
  const header = document.createElement("div");
  header.className = "user-card-header";
  const identity = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = user.name || user.email;
  const email = document.createElement("small");
  email.textContent = user.email;
  identity.append(name, email);
  const badge = document.createElement("span");
  badge.className = `account-state ${user.status}`;
  badge.textContent = t(`account${user.status[0].toUpperCase()}${user.status.slice(1)}`);
  header.append(identity, badge);
  card.append(header);

  const usage = document.createElement("p");
  usage.className = "user-usage";
  usage.textContent = `${t("usageSummary")}: ${user.usage.services} / ${user.quotas.max_services ?? t("unlimited")} services · ${user.usage.monthly_builds} / ${user.quotas.monthly_builds ?? t("unlimited")} builds · ${formatBytes(user.usage.storage_bytes)} storage · ${formatBytes(user.usage.bandwidth_bytes)} bandwidth · ${user.active_sessions} sessions`;
  card.append(usage);
  if (user.role === "admin") {
    const owner = document.createElement("p");
    owner.className = "field-help";
    owner.textContent = `${t("admin")} · ${t("unlimited")}`;
    card.append(owner);
    return card;
  }

  const form = document.createElement("form");
  form.className = "user-edit-form";
  form.dataset.userId = user.id;
  const stateOptions = ["pending", "approved", "rejected", "suspended", "banned"]
    .map((status) => [status, t(`account${status[0].toUpperCase()}${status.slice(1)}`)]);
  addField(form, t("accountState"), makeSelect(stateOptions, user.status));
  addField(form, t("plan"), makeSelect(state.plans.map((plan) => [plan.id, plan.name]), user.plan_id));

  const numericFields = [
    ["max_services", t("maxServices"), 0],
    ["monthly_builds", t("monthlyBuilds"), 0],
    ["storage_gb", t("storageGb"), 0],
    ["bandwidth_gb", t("bandwidthGb"), 0],
    ["ram_mb", t("ramMb"), 64],
    ["cpu_cores", t("cpuCores"), 0.1]
  ];
  for (const [key, caption, min] of numericFields) {
    const input = document.createElement("input");
    input.type = "number";
    input.min = String(min);
    input.step = key === "cpu_cores" ? "0.1" : "1";
    input.value = user.overrides?.[key] ?? "";
    input.placeholder = t("defaultQuota");
    input.dataset.quota = key;
    const container = document.createElement("label");
    container.className = "admin-field";
    const title = document.createElement("span");
    title.textContent = caption;
    const unlimitedLabel = document.createElement("span");
    unlimitedLabel.className = "unlimited-control";
    const unlimited = document.createElement("input");
    unlimited.type = "checkbox";
    unlimited.checked = user.overrides?.[key] === null;
    unlimited.dataset.unlimited = key;
    unlimited.addEventListener("change", () => { input.disabled = unlimited.checked; });
    input.disabled = unlimited.checked;
    unlimitedLabel.append(unlimited, document.createTextNode(t("setUnlimited")));
    container.append(title, input, unlimitedLabel);
    form.append(container);
  }
  const expiry = document.createElement("input");
  expiry.type = "datetime-local";
  const expiryTimestamp = user.overrides?.expires_at ? new Date(user.overrides.expires_at).getTime() : NaN;
  if (Number.isFinite(expiryTimestamp)) {
    const localDate = new Date(expiryTimestamp - new Date().getTimezoneOffset() * 60000);
    expiry.value = localDate.toISOString().slice(0, 16);
  }
  expiry.dataset.quota = "expires_at";
  addField(form, t("overrideExpiry"), expiry);

  const actions = document.createElement("div");
  actions.className = "user-edit-actions";
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "primary-button";
  save.textContent = t("saveChanges");
  actions.append(save);
  if (user.active_sessions > 0) {
    const revoke = document.createElement("button");
    revoke.type = "button";
    revoke.className = "secondary-button";
    revoke.textContent = t("revokeSessions");
    revoke.addEventListener("click", async () => {
      try {
        await request(`/api/admin/users/${encodeURIComponent(user.id)}/sessions/revoke`, { method: "POST", body: "{}" });
        showToast(t("sessionsRevoked"));
        await loadAdmin();
      } catch (error) {
        showToast(error.message || t("genericError"));
      }
    });
    actions.append(revoke);
  }
  form.append(actions);
  const error = document.createElement("p");
  error.className = "form-error";
  error.setAttribute("role", "alert");
  form.append(error);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    error.textContent = "";
    const overrides = {};
    for (const input of $$("[data-quota]", form)) {
      if (!input.value) continue;
      overrides[input.dataset.quota] = input.dataset.quota === "expires_at"
        ? new Date(input.value).toISOString()
        : Number(input.value);
    }
    for (const checkbox of $$("[data-unlimited]", form)) {
      if (checkbox.checked) overrides[checkbox.dataset.unlimited] = null;
    }
    try {
      await request(`/api/admin/users/${encodeURIComponent(user.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: $("select", form).value,
          plan_id: form.querySelectorAll("select")[1].value,
          overrides
        })
      });
      showToast(t("changesSaved"));
      await loadAdmin();
    } catch (requestError) {
      error.textContent = requestError.message || t("genericError");
    } finally {
      save.disabled = false;
    }
  });
  card.append(form);

  const hint = document.createElement("p");
  hint.className = "field-help";
  hint.textContent = t("quotaEditHelp");
  card.append(hint);
  return card;
}

function renderAdmin(users, entries) {
  const userContainer = $("#admin-users");
  userContainer.replaceChildren();
  if (users.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-admin";
    empty.textContent = t("noUsers");
    userContainer.append(empty);
  } else {
    users.forEach((user) => userContainer.append(userCard(user)));
  }

  const auditContainer = $("#admin-audit");
  auditContainer.replaceChildren();
  if (entries.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-admin";
    empty.textContent = t("noAudit");
    auditContainer.append(empty);
    return;
  }
  for (const entry of entries) {
    const row = document.createElement("article");
    row.className = "audit-entry";
    const action = document.createElement("strong");
    action.textContent = entry.action;
    const actor = document.createElement("span");
    actor.textContent = entry.actor_email;
    const date = document.createElement("time");
    date.dateTime = entry.created_at;
    date.textContent = formatDate(entry.created_at);
    const details = document.createElement("small");
    details.textContent = JSON.stringify(entry.details || {});
    row.append(action, actor, date, details);
    auditContainer.append(row);
  }
}

async function loadAdmin() {
  if (state.user?.role !== "admin") return;
  $("#admin-error").textContent = "";
  try {
    const [userResult, auditResult] = await Promise.all([
      request("/api/admin/users"),
      request("/api/admin/audit")
    ]);
    state.plans = userResult.plans || [];
    renderAdmin(userResult.users || [], auditResult.entries || []);
  } catch (error) {
    $("#admin-error").textContent = error.message || t("genericError");
  }
}

function projectRow(project) {
  const row = document.createElement("tr");
  row.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) return;
    openDetails(project.id);
  });

  const nameCell = document.createElement("td");
  const nameWrap = document.createElement("div");
  nameWrap.className = "project-name-cell";
  const symbol = document.createElement("span");
  symbol.className = "project-symbol";
  symbol.textContent = project.type === "worker" ? "⌘" : "⌁";
  const title = document.createElement("span");
  title.className = "project-title";
  const strong = document.createElement("strong");
  strong.textContent = project.name;
  const small = document.createElement("small");
  small.textContent = project.repo.replace(/^https:\/\/github\.com\//, "");
  title.append(strong, small);
  nameWrap.append(symbol, title);
  nameCell.append(nameWrap);

  const typeCell = document.createElement("td");
  const typeLabel = document.createElement("span");
  typeLabel.className = "type-label";
  const typeSymbol = document.createElement("span");
  typeSymbol.className = "type-symbol";
  typeSymbol.textContent = project.type === "worker" ? "⌘" : "⌁";
  typeLabel.append(typeSymbol, document.createTextNode(t(project.type === "worker" ? "typeWorker" : "typeWeb")));
  typeCell.append(typeLabel);

  const statusCell = document.createElement("td");
  const status = document.createElement("span");
  status.className = `status-pill ${project.status || "unknown"}`;
  status.textContent = t(statusKey(project.status));
  statusCell.append(status);

  const urlCell = document.createElement("td");
  if (project.type === "web" && project.publicUrl) {
    const link = document.createElement("a");
    link.className = "service-url";
    link.href = project.publicUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = project.publicUrl.replace(/^https?:\/\//, "");
    urlCell.append(link);
  } else {
    urlCell.textContent = project.type === "worker" ? "—" : t("urlPending");
  }

  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(project.updatedAt);
  const actionCell = document.createElement("td");
  const actionButton = document.createElement("button");
  actionButton.className = "row-menu";
  actionButton.type = "button";
  actionButton.setAttribute("aria-label", `${project.name} details`);
  actionButton.textContent = "···";
  actionButton.addEventListener("click", (event) => { event.stopPropagation(); openDetails(project.id); });
  actionCell.append(actionButton);
  row.append(nameCell, typeCell, statusCell, urlCell, dateCell, actionCell);
  return row;
}

function renderProjects() {
  const body = $("#projects-body");
  body.replaceChildren();
  const search = $("#project-search").value.trim().toLowerCase();
  const filtered = state.projects.filter((project) => `${project.name} ${project.repo} ${project.type}`.toLowerCase().includes(search));
  $("#loading-projects").hidden = true;
  $("#empty-state").hidden = filtered.length !== 0;
  if (state.projects.length > 0 && filtered.length === 0) {
    $("#empty-state").hidden = false;
    $("[data-i18n='emptyTitle']").textContent = t("noSearchResults");
  } else {
    $("[data-i18n='emptyTitle']").textContent = t("emptyTitle");
  }
  filtered.forEach((project) => body.append(projectRow(project)));
  $("#active-count").textContent = state.projects.filter((project) => project.status === "running").length;
  $("#project-count").textContent = state.projects.length;
}

async function loadProjects() {
  try {
    const result = await request("/api/projects");
    state.projects = result.projects || [];
    renderProjects();
    if (state.selectedProject) {
      state.selectedProject = state.projects.find((project) => project.id === state.selectedProject.id) || null;
      if (state.selectedProject) renderDetails(state.selectedProject);
      else closeModal("details-modal");
    }
  } catch (error) {
    showToast(error.message || t("apiUnavailable"));
  }
}

async function loadHealth() {
  try {
    const health = await request("/api/health");
    const status = $(".metric-status");
    status.classList.toggle("offline", !health.healthy);
    status.lastElementChild.textContent = t(health.healthy ? "healthy" : "serverOffline");
  } catch {
    $(".metric-status").classList.add("offline");
    $(".metric-status").lastElementChild.textContent = t("serverOffline");
  }
}

function closeModal(id) {
  $(`#${id}`).hidden = true;
}

function openModal(id) {
  $(`#${id}`).hidden = false;
}

function renderDetails(project) {
  $("#details-title").textContent = project.name;
  const meta = $("#details-meta");
  meta.replaceChildren();
  const items = [
    [t("labelRepository"), project.repo],
    [t("labelType"), t(project.type === "worker" ? "typeWorker" : "typeWeb")],
    [t("labelAddress"), project.publicUrl || t("urlPending")]
  ];
  items.forEach(([label, value]) => {
    const box = document.createElement("div");
    box.className = "meta-box";
    const small = document.createElement("small");
    small.textContent = label;
    const strong = document.createElement("strong");
    strong.textContent = value;
    box.append(small, strong);
    meta.append(box);
  });
  $("#stop-project").textContent = project.status === "running" ? t("stop") : t("start");
  $("#logs-output").textContent = t("loading");
}

async function loadLogs() {
  const project = state.selectedProject;
  if (!project) return;
  $("#logs-output").textContent = t("loading");
  try {
    const result = await request(`/api/projects/${encodeURIComponent(project.id)}/logs`);
    $("#logs-output").textContent = result.logs || t("noLogs");
  } catch (error) {
    $("#logs-output").textContent = error.message || t("logError");
  }
}

async function openDetails(id) {
  const project = state.projects.find((item) => item.id === id);
  if (!project) return;
  state.selectedProject = project;
  renderDetails(project);
  openModal("details-modal");
  await loadLogs();
}

async function initialize() {
  applyLanguage();
  setScreen("loading-screen");
  try {
    const result = await request("/api/session");
    if (result.authenticated) {
      await loadAccount();
      setScreen(null);
      await loadProjects();
      await loadHealth();
      state.refreshTimer = setInterval(loadProjects, 15000);
    } else {
      setScreen("login-screen");
    }
  } catch {
    setScreen("backend-unavailable");
  }
}

$("#language-select").addEventListener("change", (event) => {
  state.language = event.target.value === "bn" ? "bn" : "en";
  localStorage.setItem("max-hosting-language", state.language);
  applyLanguage();
});

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("button[type='submit']", event.currentTarget);
  const original = button.textContent;
  button.disabled = true;
  button.textContent = t("loginBusy");
  $("#login-error").textContent = "";
  try {
    await request("/api/login", {
      method: "POST",
      body: JSON.stringify({ email: $("#login-email").value.trim(), password: $("#admin-password").value })
    });
    await loadAccount();
    $("#admin-password").value = "";
    setScreen(null);
    await loadProjects();
    await loadHealth();
    state.refreshTimer = setInterval(loadProjects, 15000);
  } catch (error) {
    $("#login-error").textContent = error.message || t("invalidLogin");
  } finally {
    button.disabled = false;
    button.textContent = original;
  }
});

$("#show-signup").addEventListener("click", () => {
  $("#login-form").hidden = true;
  $("#signup-form").hidden = false;
  $(".auth-card h1").textContent = t("createAccount");
  $(".auth-card > p").textContent = t("approvalNote");
});

$("#show-login").addEventListener("click", () => {
  $("#signup-form").hidden = true;
  $("#login-form").hidden = false;
  $(".auth-card h1").textContent = t("welcomeBack");
  $(".auth-card > p").textContent = t("loginDescription");
});

$("#signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("button[type='submit']", event.currentTarget);
  button.disabled = true;
  $("#signup-error").textContent = "";
  try {
    await request("/api/signup", {
      method: "POST",
      body: JSON.stringify({
        name: $("#signup-name").value.trim(),
        email: $("#signup-email").value.trim(),
        password: $("#signup-password").value
      })
    });
    $("#signup-form").reset();
    $("#show-login").click();
    $("#login-error").textContent = t("requestSubmitted");
  } catch (error) {
    $("#signup-error").textContent = error.message || t("genericError");
  } finally {
    button.disabled = false;
  }
});

$("#admin-nav").addEventListener("click", (event) => {
  event.preventDefault();
  setView("admin");
});

$(".side-nav a[href='#projects']").addEventListener("click", (event) => {
  event.preventDefault();
  setView("projects");
});

$("#refresh-admin").addEventListener("click", loadAdmin);

["open-deploy", "empty-deploy"].forEach((id) => {
  $(`#${id}`).addEventListener("click", () => {
    $("#deploy-error").textContent = "";
    openModal("deploy-modal");
  });
});

$$("[data-close]").forEach((button) => button.addEventListener("click", () => closeModal(button.dataset.close)));
$$(".modal-backdrop").forEach((backdrop) => backdrop.addEventListener("click", (event) => {
  if (event.target === backdrop) backdrop.hidden = true;
}));

$("#service-type").addEventListener("change", (event) => {
  const isWeb = event.target.value === "web";
  $("#port-field").hidden = !isWeb;
  $("#container-port").required = isWeb;
});

$("#deploy-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("button[type='submit']", event.currentTarget);
  const body = {
    name: $("#project-name").value.trim(),
    repo: $("#repo-url").value.trim(),
    type: $("#service-type").value,
    port: Number($("#container-port").value),
    env: $("#project-env").value
  };
  if (!body.name || !body.repo) {
    $("#deploy-error").textContent = t("deployRequired");
    return;
  }
  button.disabled = true;
  button.textContent = t("deployBusy");
  $("#deploy-error").textContent = "";
  try {
    await request("/api/projects", { method: "POST", body: JSON.stringify(body) });
    closeModal("deploy-modal");
    event.currentTarget.reset();
    $("#port-field").hidden = false;
    $("#container-port").required = true;
    showToast(t("projectCreated"));
    await loadProjects();
  } catch (error) {
    $("#deploy-error").textContent = error.message || t("genericError");
  } finally {
    button.disabled = false;
    button.replaceChildren();
    const label = document.createElement("span");
    label.textContent = t("deployProject");
    const icon = document.createElement("span");
    icon.textContent = "↗";
    button.append(label, icon);
  }
});

$("#project-search").addEventListener("input", renderProjects);
$("#refresh-projects").addEventListener("click", loadProjects);
$("#refresh-logs").addEventListener("click", loadLogs);

$("#stop-project").addEventListener("click", async () => {
  const project = state.selectedProject;
  if (!project) return;
  const endpoint = project.status === "running" ? "stop" : "start";
  try {
    await request(`/api/projects/${encodeURIComponent(project.id)}/${endpoint}`, { method: "POST", body: "{}" });
    showToast(t(endpoint === "stop" ? "projectStopped" : "projectStarted"));
    await loadProjects();
    await loadLogs();
  } catch (error) {
    showToast(error.message || t("genericError"));
  }
});

$("#redeploy-project").addEventListener("click", async () => {
  if (!state.selectedProject) return;
  try {
    await request(`/api/projects/${encodeURIComponent(state.selectedProject.id)}/deploy`, { method: "POST", body: "{}" });
    showToast(t("projectRedeploying"));
    await loadProjects();
    await loadLogs();
  } catch (error) {
    showToast(error.message || t("genericError"));
  }
});

$("#delete-project").addEventListener("click", async () => {
  const project = state.selectedProject;
  if (!project || !window.confirm(t("confirmDelete"))) return;
  try {
    await request(`/api/projects/${encodeURIComponent(project.id)}`, { method: "DELETE" });
    state.selectedProject = null;
    closeModal("details-modal");
    showToast(t("projectDeleted"));
    await loadProjects();
  } catch (error) {
    showToast(error.message || t("genericError"));
  }
});

$("#logout").addEventListener("click", async () => {
  try {
    await request("/api/logout", { method: "POST", body: "{}" });
    clearInterval(state.refreshTimer);
    state.projects = [];
    state.user = null;
    state.quotas = null;
    state.usage = null;
    state.selectedProject = null;
    $("#login-form").reset();
    $("#signup-form").reset();
    $("#signup-form").hidden = true;
    $("#login-form").hidden = false;
    $(".auth-card h1").textContent = t("welcomeBack");
    $(".auth-card > p").textContent = t("loginDescription");
    setScreen("login-screen");
  } catch (error) {
    showToast(error.message || t("genericError"));
  }
});

initialize();
