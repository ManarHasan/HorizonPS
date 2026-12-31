# Environment Variables

The project uses separate env examples for local development, Docker Compose, and staging.

## Files

- `apps/api/.env.example`: local API development from the host machine.
- `apps/api/.env.compose.example`: API running inside Docker Compose.
- `apps/api/.env.staging.example`: VPS/staging template with placeholders.
- `apps/web/.env.example`: local Vite development.
- `apps/web/.env.staging.example`: staging web build template.

## API Variables

| Variable | Required | Secret | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | No | `development`, `test`, or `production`. |
| `PORT` | Yes | No | API port, default `3000`. |
| `WEB_ORIGIN` | Yes | No | Browser origin allowed by CORS. |
| `DATABASE_URL` | Yes | Yes | Use `localhost` locally and `postgres` in Compose. |
| `AI_ENABLED` | No | No | Default `true`. `false` leaves out AI review and makes `REDIS_URL`, `AI_BASE_URL` and `AI_MODEL` optional. |
| `WEB_DIST_DIR` | No | No | When set, the API also serves the built web app from this folder. |
| `SEED_PASSWORD` | No | Yes | Password for seeded users. Defaults to the public demo password. Required by `deploy:prepare`. |
| `REDIS_URL` | Yes | No | Use `localhost` locally and `redis` in Compose. |
| `JWT_ACCESS_SECRET` | Yes | Yes | Use a long random value outside local dev. |
| `JWT_REFRESH_SECRET` | Yes | Yes | Must differ from access secret. |
| `JWT_ACCESS_TTL` | Yes | No | Example: `15m`. |
| `JWT_REFRESH_TTL` | Yes | No | Example: `7d`. |
| `MINIO_ENDPOINT` | Yes | No | Use `localhost` locally and `minio` in Compose. |
| `MINIO_PORT` | Yes | No | Default `9000`. |
| `MINIO_ACCESS_KEY` | Yes | Yes | Replace for staging/production. |
| `MINIO_SECRET_KEY` | Yes | Yes | Replace for staging/production. |
| `MINIO_BUCKET` | Yes | No | Private app bucket. |
| `AI_BASE_URL` | Yes | No | Local/private Ollama-compatible endpoint. |
| `AI_MODEL` | Yes | No | Model name used by AI jobs. Must exactly match an installed Ollama model from `ollama list` or `/api/tags`. |

## Web Variables

| Variable | Required | Secret | Notes |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | No | Public browser value. Use `/api/v1` behind reverse proxy. |
| `VITE_AI_ENABLED` | No | No | `false` hides AI review. Set it together with `AI_ENABLED`. |
| `VITE_DEMO_LOGIN` | No | No | `false` stops the login page from showing and prefilling demo users. |

## Rules

- Do not commit real `.env` files.
- Do not use `.env.example` secrets for staging or production.
- API containers should use Docker service hostnames, not `localhost`.
- Vite variables are public because they are bundled into browser code.
