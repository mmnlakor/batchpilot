# Contributing to BatchPilot

Thank you for your interest in contributing. BatchPilot is a workflow orchestration control plane: a Spring Boot modular monolith plus an Angular SPA.

Please read this guide before opening a pull request. By participating, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Repository Layout

| Path | Stack | Notes |
|------|-------|-------|
| `backend/` | Java 21, Spring Boot, Maven | Modular monolith; only `batchpilot-app` is runnable |
| `frontend/` | Angular 19, TypeScript | SPA consuming `/api/v1` |
| `.github/workflows/` | GitHub Actions | Backend and frontend CI |

Setup instructions: [README.md](README.md), [backend/README.md](backend/README.md), [frontend/README.md](frontend/README.md).

## Branch Strategy

| Branch | Purpose |
|--------|---------|
| **`dev`** | Day-to-day integration; direct pushes allowed |
| **`prod`** | Release line; changes land via pull request from `dev` |

Typical flow:

1. Branch from **`dev`** for your work (`feat/my-change`, `fix/issue-123`).
2. Open a pull request targeting **`dev`**.
3. After review and green CI, merge to **`dev`**.
4. Promote to **`prod`** with a `dev` → `prod` pull request when ready for release.

Do not force-push to **`prod`**.

## Development Setup

### Backend

Requirements: **JDK 21**, **Maven 3.9+**

```bash
cd backend
mvn clean verify
mvn -pl batchpilot-app spring-boot:run -Dspring-boot.run.profiles=dev
```

- API: http://localhost:8080  
- OpenAPI: http://localhost:8080/swagger-ui.html  
- Use JDK 21 — JDK 26+ can break Mockito-based tests.

### Frontend

Requirements: **Node.js 20+**, **npm 9+**

```bash
cd frontend
npm ci
npm start
```

- UI: http://localhost:4200 (proxies `/api` to port 8080)  
- Set `useMockApi: false` in `frontend/src/environments/environment.ts` when testing against the real backend.

## How to Contribute

### Bugs and features

1. Search [existing issues](https://github.com/DevStrikerTech/batchpilot/issues) to avoid duplicates.
2. Open an issue describing the problem or proposal (bug reports: steps to reproduce, expected vs actual).
3. Fork or branch, implement the fix/feature, and open a PR.

### Pull requests

- Keep PRs **focused** — one logical change per PR when possible.
- Fill in the PR description: what changed, why, and how you tested it.
- Ensure CI passes:
  - **Backend CI** — `mvn -B clean verify` in `backend/`
  - **Frontend CI** — `npm ci && npm run build` in `frontend/`
- Link related issues (`Fixes #123`).

### Commit messages

Use clear, imperative subject lines. Conventional prefixes are welcome:

```
feat(backend): add REST datasource connectivity test
fix(frontend): correct run status badge on failed steps
docs: update README troubleshooting section
chore(ci): bump Node version in frontend workflow
test(runtime): assert failed node marks run as FAILED
```

Keep the subject under ~72 characters; add a body when the why is not obvious.

## Code Guidelines

### Backend

- **Spring Data JDBC** for persistence (not JPA for MVP).
- REST controllers live in **`batchpilot-api`** only.
- Domain logic belongs in the appropriate capability module (`batchpilot-workflow`, `batchpilot-runtime`, etc.).
- Shared DTOs and enums go in **`batchpilot-shared`**.
- Schema changes require a Flyway migration in `backend/batchpilot-app/src/main/resources/db/migration/`.
- Collection endpoints should return **`PageResponse<T>`**, not raw lists.
- Do not expose plaintext secrets in API responses — mask or omit sensitive fields.
- Run `mvn clean verify` before pushing backend changes.

### Frontend

- Standalone Angular components and lazy-loaded routes.
- Keep API types aligned with backend DTOs and `/swagger-ui.html`.
- Prefer the REST client in `frontend/src/app/core/api/` over ad-hoc `fetch` calls.
- Run `npm run build` before pushing frontend changes.

### General

- Match existing naming and package structure (`com.batchpilot.<module>`).
- Avoid drive-by refactors unrelated to your change.
- Do not commit secrets, `backend/data/` H2 files, or local IDE config.

## Database and Migrations

- **Dev/test:** H2 (file or in-memory).
- **UAT/prod:** PostgreSQL via `BATCHPILOT_DB_*` environment variables.
- If you change an existing Flyway migration that may already be applied in shared environments, add a **new** migration instead of editing old ones in place.

## Testing

| Area | Command |
|------|---------|
| Backend (all modules) | `cd backend && mvn clean verify` |
| Backend smoke integration | Included in `batchpilot-app` tests (`ApiSmokeIntegrationTest`) |
| Frontend build | `cd frontend && npm ci && npm run build` |

Add or update tests when fixing bugs or adding behavior that can be verified automatically.

## API Changes

When you add or change REST endpoints:

1. Implement in the correct backend module and controller.
2. Update OpenAPI annotations if used on the controller.
3. Update frontend API client/types if the UI consumes the endpoint.
4. Verify against `http://localhost:8080/swagger-ui.html`.

## Security

See [SECURITY.md](SECURITY.md). Do not open public issues for vulnerabilities — use [private security advisories](https://github.com/DevStrikerTech/batchpilot/security/advisories/new).

## Getting Help

- **Questions:** Open a GitHub issue with the `question` label or start a discussion.
- **Security:** Follow [SECURITY.md](SECURITY.md).
- **Conduct:** See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE) that covers this project.
