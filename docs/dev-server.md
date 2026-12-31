# Dev Server on Railway (Free)

A private dev server for the team, with a fictional 24-person company. One container serves the web app and API (`Dockerfile.railway`), next to a Railway Postgres. AI review is off, so there is no Redis or Ollama.

## Set Up

1. Sign in at https://railway.com with GitHub and create a project from the `HorizonPS` repository. Free allows one project.
2. In the project, choose **Create > Database > PostgreSQL**. Keep the service name `Postgres`.
3. Open the app service. In **Settings**, set the deploy branch and choose **Networking > Generate Domain**.
4. In **Variables**, open the raw editor and paste this, with your own three secrets:

   ```text
   DATABASE_URL=${{Postgres.DATABASE_URL}}?connect_timeout=30
   WEB_ORIGIN=https://${{RAILWAY_PUBLIC_DOMAIN}}
   JWT_ACCESS_SECRET=
   JWT_REFRESH_SECRET=
   SEED_PASSWORD=
   ```

   `SEED_PASSWORD` is the login password for every seeded user and needs at least 12 characters. The repository is public, so never commit it.
5. Deploy. `railway.json` sets the build, the health check, and a pre-deploy step that migrates the database and seeds it once.

The first deploy fails if it starts before steps 2 to 4 are done. Redeploy afterwards.

To generate a secret in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Logins

All use `SEED_PASSWORD`. The full list is in `apps/api/prisma/seed-company.ts`.

| Email | Role |
| --- | --- |
| `owner@horizonps.local` | Owner (CEO) |
| `dana.saleh@horizonps.local` | HR admin |
| `manager@horizonps.local` | Engineering manager |
| `rami.shaheen@horizonps.local` | Sales manager |
| `employee@horizonps.local` | Frontend developer |
| `platform@horizonps.local` | Platform admin |

## Limits

- Free includes $5 of usage a month. If it runs out, services stop until the next cycle.
- Services sleep when idle, so the first request after a break is slow.
- Uploaded CVs are lost on redeploys and restarts. Free allows one volume, which Postgres uses.
- Data survives deploys. Seeded attendance covers the 60 days before the first deploy.

## Start Over With Fresh Data

Delete the Postgres service, add a new one with the same name, then redeploy the app. This erases everything in it.
