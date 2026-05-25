# Security Policy

## Supported Versions

BatchPilot is under active development. Security fixes are applied to the latest code on **`prod`** and backported to **`dev`** when relevant.

| Branch | Status |
|--------|--------|
| `prod` | Supported — production release line |
| `dev`  | Supported — integration branch |
| Other branches / old tags | Not supported unless explicitly noted in a release |

There are no long-term LTS releases yet. Deploy the latest `prod` merge unless you maintain a private fork.

## Reporting a Vulnerability

**Please do not open public GitHub issues for security vulnerabilities.**

Report security issues privately using one of these channels:

1. **GitHub private vulnerability reporting (preferred)**  
   [Open a private security advisory](https://github.com/DevStrikerTech/batchpilot/security/advisories/new) on this repository.

2. **Direct contact with maintainers**  
   Email or message a repository maintainer privately if you cannot use GitHub advisories.

We aim to acknowledge reports within **3 business days** and will keep you informed of progress.

### What to include

- A clear description of the issue and potential impact
- Steps to reproduce, including version/commit or branch
- Proof-of-concept code or logs if available (redact secrets)
- Suggested fix or mitigation, if you have one
- Your contact details for follow-up

### What to expect

- Triage and severity assessment
- A coordinated fix on `dev`, then promotion to `prod` via pull request
- Credit in the advisory or release notes (unless you prefer to remain anonymous)

## Scope

### In scope

- The BatchPilot backend (`/backend`) — REST API, workflow runtime, datasource handling, Spring Batch integration, AI/MCP endpoints
- The BatchPilot frontend (`/frontend`) — UI, API client, authentication flows (when added)
- CI workflows under `.github/workflows/` that build or deploy the project
- Default configuration in `application-*.yml` and environment variable handling

### Out of scope (unless they enable exploitation of BatchPilot itself)

- Vulnerabilities in third-party dependencies already tracked upstream (report to the upstream project; tell us if BatchPilot is uniquely affected)
- Denial-of-service from intentionally oversized workflow payloads without a practical default deployment impact
- Issues requiring physical access to a developer machine
- Misconfiguration of production infrastructure outside this repository (firewalls, IAM, K8s cluster hardening, etc.)

## Security Considerations

BatchPilot is an **MVP orchestration control plane**. Be aware of the following when deploying or contributing:

### Authentication and authorization

Real authentication (OAuth2/JWT, RBAC) is **not fully implemented yet**. Do not expose an unsecured instance to the public internet. Use network isolation, reverse-proxy auth, or VPN until hardening milestones land.

### Secrets and datasource credentials

- Datasource connection properties may include passwords, API keys, and tokens.
- API responses **mask** common secret fields, but secrets are still stored in the application database.
- Protect database backups, H2 files in dev (`backend/data/`), and PostgreSQL instances in uat/prod.
- Never commit credentials, `.env` files, or production connection strings to the repository.

### MCP tools and AI endpoints

- MCP tool invocation can trigger workflows and read operational data.
- AI chat endpoints may forward context to external model providers (Ollama, Mistral, Hugging Face).
- Restrict access to `/api/v1/mcp/**` and `/api/v1/ai/**` in untrusted environments.

### H2 console (dev only)

The H2 web console is enabled in the **`dev`** profile. It must **never** be enabled in production. Do not expose port 8080 with the dev profile on a public network.

### Dependency updates

Backend and frontend dependencies are updated through normal development. If you discover a CVE affecting BatchPilot’s dependency tree, report it using the process above and include the affected module (`backend/pom.xml` or `frontend/package.json`).

## Safe Disclosure

We support coordinated disclosure. Please allow reasonable time to patch before public disclosure. We will work with you on an disclosure timeline when the fix is ready.

## Security Best Practices for Operators

- Run with profile **`prod`** or **`uat`** and supply database credentials via environment variables (`BATCHPILOT_DB_*`).
- Use TLS termination at a reverse proxy or load balancer.
- Restrict ingress to trusted networks or identity-aware proxies.
- Rotate datasource and database credentials regularly.
- Review MCP audit logs (`GET /api/v1/mcp/audit-logs`) for unexpected tool use.

Thank you for helping keep BatchPilot and its users safe.
