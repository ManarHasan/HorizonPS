# Public Demo Deployment

`infra/demo` runs HorizonPS with seeded dummy data on one server, with automatic HTTPS. It is separate from `infra/docker-compose.yml` and must never hold real data.

## Needs

- A Linux VPS with Docker Engine and the Compose plugin. Aim for 4 GB RAM, since the images are built on the server.
- A domain or subdomain whose DNS A record points at the VPS.
- Inbound ports 22, 80 and 443 open. Nothing else is published.

## Deploy

On the server:

```bash
git clone https://github.com/ManarHasan/HorizonPS.git
cd HorizonPS/infra/demo
cp .env.example .env
openssl rand -hex 32   # run three times, one value per secret
nano .env              # set DEMO_DOMAIN and the three secrets
docker compose up -d --build
```

Open `https://<DEMO_DOMAIN>`. The login form is prefilled with the demo owner.

Set `POSTGRES_PASSWORD` before the first start. Changing it later has no effect on the existing database volume.

## Behaviour

- Every `docker compose up`, and every `DEMO_RESET_SECONDS` (24 hours by default), wipes the database and uploads and re-seeds them.
- Owner, manager and employee logins work. The platform admin is disabled because the seeded password is public.
- Creating invites is blocked, and login, password reset and job applications are rate limited.
- Candidate AI reviews use the built-in keyword-matching fallback, as no Ollama model runs.

## Operate

```bash
docker compose ps                                              # status
docker compose logs -f api demo-reset                          # logs
docker compose exec demo-reset npx tsx prisma/demo-reset.ts    # reset now
git pull && docker compose up -d --build                       # update
docker compose down                                            # stop
```

## Test Locally

Use `DEMO_DOMAIN=localhost`, `HTTP_PORT=8088` and `HTTPS_PORT=8443` in `.env`, then open `https://localhost:8443` and accept the local certificate warning.
