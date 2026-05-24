# Branching Strategy

## Branches

| Branch | Purpose | Direct push | Merge policy |
|--------|---------|-------------|--------------|
| `dev` | Active development | Allowed | CI must pass |
| `prod` | Production-ready code | **Not allowed** | PR from `dev` only, CI must pass |

## Workflow

1. Push feature work directly to `dev` (for now).
2. Open a PR from `dev` → `prod` when ready to release.
3. `prod` requires at least one approving review and passing CI checks.

## CI

Both branches run:

- **Backend CI** — `mvn -f backend/pom.xml verify`
- **Frontend CI** — `npm ci && npm run build`

Workflows trigger on push and pull request to `dev` or `prod`.
