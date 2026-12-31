#!/bin/sh
# Starts the dev server. Free hosts have no pre-deploy step, so the database is prepared here.
set -e
export WEB_ORIGIN="${WEB_ORIGIN:-$RENDER_EXTERNAL_URL}"
# A sleeping database can take longer to wake than Prisma's 5 second default.
case "$DATABASE_URL" in
  *connect_timeout=*) ;;
  *\?*) export DATABASE_URL="$DATABASE_URL&connect_timeout=30" ;;
  *) export DATABASE_URL="$DATABASE_URL?connect_timeout=30" ;;
esac
# Migrating and seeding is slow on a small CPU, so skip it when only waking from sleep.
node apps/api/prisma/is-prepared.mjs || npm run deploy:prepare -w @horizonps/api
exec node apps/api/dist/main.js
