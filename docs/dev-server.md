# Dev Server on Render and Neon (Free)

A private dev server for the team, with a fictional 24-person company. One Render container serves the web app and API (`Dockerfile.hosted`), and Neon hosts the Postgres database. AI review is off, so there is no Redis or Ollama.

Render's own free Postgres is deleted after 30 days, which is why the database is on Neon.

## Set Up

1. Sign in at https://neon.com with GitHub and create a project in **AWS Europe (Frankfurt)**.
2. Choose **Connect**, turn **Connection pooling** off, and copy the connection string. Migrations need the direct connection.
3. Sign in at https://render.com with GitHub. Choose **New > Blueprint**, pick the `HorizonPS` repository and the `feat/demo-deployment` branch.
4. Fill in the two values Render asks for:
   - `DATABASE_URL`: the Neon connection string.
   - `SEED_PASSWORD`: the login password for every seeded user, at least 12 characters. The repository is public, so never commit it.
5. Apply. `render.yaml` sets everything else, including the JWT secrets.

The first start migrates and seeds the database, so give it a few minutes. The address is on the service's page in Render.

If you merge the branch, change `branch` in `render.yaml` too.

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

- Render sleeps after 15 minutes without visitors. The next visit takes a minute or more to load.
- Render Free has 0.1 CPU, so pages and logins are slower than on a normal server.
- Uploaded CVs are lost whenever Render redeploys, restarts or sleeps.
- Render Free includes 750 hours a month, and Neon Free 1 GB of storage and 100 compute hours. Hitting a limit pauses the server until the next month.
- Data in Neon survives deploys. Seeded attendance covers the 60 days before the first deploy.

## Start Over With Fresh Data

Create a new Neon project, put its connection string in `DATABASE_URL` on Render, and redeploy. Then delete the old Neon project.
