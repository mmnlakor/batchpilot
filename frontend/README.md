# BatchPilot Frontend

Angular frontend workspace for BatchPilot. CI builds on push to `dev` and `prod`.

This frontend is maintained by Codex for the BatchPilot monorepo.

## Stack

- Angular 19
- TypeScript strict mode
- Standalone components and route-level lazy loading
- Micro-frontend-friendly feature folders
- Mock API client by default, real REST client available for `/api/v1`

## Local Development

```bash
npm install
npm start
```

The Angular dev server proxies `/api` and Spring metadata endpoints to `http://localhost:8080`.

To use the real backend client, set `useMockApi` to `false` in `src/environments/environment.ts`.
