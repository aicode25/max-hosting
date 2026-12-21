# Max Hosting

Max Hosting is a self-hosted dashboard for deploying public GitHub repositories as Docker services on a dedicated VPS. It supports web apps and always-on workers/bots, detects common runtimes, and gives web services HTTPS subdomains through Traefik. The UI defaults to English and can be switched to বাংলা.

## Platform features

- Email/password accounts with pending, approved, rejected, suspended, and banned states. Administrators approve sign-ups and can immediately revoke sessions.
- Admin panel for user status, plans, quota overrides with expiry, session revocation, and an audit log.
- Free, Builder, and Pro quotas; the workspace owner bypasses account quotas while retaining the configured per-container safety defaults. Defaults are 3/10/25 services, 20/100/300 monthly builds, 5/25/100 GB persistent storage, 512/1024/2048 MB RAM, and 0.5/1/2 CPU cores. Free accounts get one concurrent build; Builder gets two and Pro gets four.
- Deploy, redeploy, stop, start, view recent logs, and delete services. Banning an account stops its services and disables its web domains.
- Public GitHub repositories only. A repository Dockerfile takes precedence; otherwise the builder detects Node.js, Python, Go, Ruby, Java, PHP, Rust, Deno, and static HTML projects. Add a `Procfile` with `web:` or `worker:` when auto-detection needs a start command.
- Encrypted-at-rest project environment variables, per-project Docker networks and persistent data volumes, plus container CPU, memory, process, and Linux capability restrictions.
- Free-plan web services sleep after 15 idle minutes and wake on the next request. Worker services stay on. Builder and Pro web services do not auto-sleep.
- Traefik access logs are used for bandwidth accounting. An account with a bandwidth override is stopped when its measured web egress exceeds that monthly cap.

This is a single-VPS platform, not full Railway parity: managed databases, private repositories, multi-region deployments, and advanced autoscaling are not included. It is not a hardened hostile-tenant boundary.

## Requirements

- A dedicated Linux VPS with Docker Engine and the Docker Compose plugin.
- A dashboard domain and an app domain. Point `DASHBOARD_DOMAIN` and a wildcard `*.APP_DOMAIN` DNS record to the VPS.
- Inbound TCP ports 80 and 443 open for Traefik and Let's Encrypt.
- Sufficient disk, RAM, and CPU for your workloads. The global container defaults are 512 MB RAM, 1 CPU, and 128 processes; plans apply their own RAM/CPU caps when a service is deployed.

## Configure and start

```bash
cp .env.example .env
```

Edit `.env` with a valid `ADMIN_EMAIL`, a unique `ADMIN_PASSWORD` of at least 16 characters, the two domains, and `ACME_EMAIL`. Generate the encryption key with `openssl rand -hex 32`. The owner account is bootstrapped from the email/password on the first start; changing these environment variables later does not change an existing account's stored credentials.

```bash
docker compose up -d --build
docker compose logs -f dashboard traefik
```

After DNS and TLS are ready, open `https://$DASHBOARD_DOMAIN`. Sign in as the owner or request a user account; new accounts remain pending until an administrator approves them. Use **New project** to enter a public GitHub URL, choose **Web service** or **Worker / bot**, and optionally add one-line `KEY=value` environment variables. Web services also need their internal listening port.

The `data/` directory stores account, session, project, quota, and audit state. Docker volumes hold persistent project data. Back up `data/` and `SECRETS_KEY` together; without the key, encrypted environment values cannot be recovered. `letsencrypt/` contains certificate state. Keep `.env` private.

## Quota and measurement notes

Persistent storage is measured from project data volumes and checked before builds/starts and periodically. Image layers, build cache, and other Docker host data are not included, and volume writes are not hard-capped in real time. Bandwidth is based on Traefik's downstream response-size access-log field; accounting and shutdown are periodic, so brief overage is possible. Bandwidth limits are optional per-user overrides, not part of the default plans. Check VPS disk usage and capacity independently.

Free-plan web wake-up uses a temporary loading response while Docker starts the container and Traefik registers its route. Workers are never put to sleep. Account suspension or banning makes web domains unavailable; banning also stops all owned services.

## Security

Use a dedicated VPS, keep Docker and the host patched, and firewall the Docker API and all ports except SSH, 80, and 443. The dashboard needs access to `/var/run/docker.sock` for build/deploy operations; that socket effectively grants host-administrator control. Only deploy repositories you trust: resource and capability limits help reduce impact but do not turn Docker containers into VMs or a strong isolation boundary. For untrusted public workloads, use isolated VMs/microVMs and a hardened build/run service.

## Local checks

```bash
npm run check
npm test
```

The integration tests use fake Git and Docker executables; they do not provision real services or certificates. For actual hosting, configure the VPS, DNS, and Docker Compose deployment above.
