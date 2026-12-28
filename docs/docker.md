## Hostinger VPS with Docker Compose

The Vercel frontend calls relative `/api` URLs. The VPS runs Express and PostgreSQL as two containers. An HTTPS reverse proxy on the host routes API requests to the loopback port. PM2 is unnecessary.

### First deployment

On a Linux VPS with Docker Engine, Compose v2 or later, and OpenSSL, run the following from the repository root. Use a standard checkout with source files readable by the unprivileged container users. Create the secrets file only once and keep a protected copy for recovery.

```sh
if [ ! -e .env.docker ]; then
  (umask 077
   printf 'POSTGRES_ADMIN_PASSWORD=%s\nSWEETY_DB_PASSWORD=%s\nAPI_PORT=3081\n' \
    "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > .env.docker)
fi
chmod a+r docker/init.sql
docker compose --env-file .env.docker up -d --build --wait
docker compose --env-file .env.docker ps
curl -fsS http://127.0.0.1:3081/api/health
```

The API returns `{"status":"ok"}` after a database query succeeds. If the host already uses port 3081, set `API_PORT` in `.env.docker` to a free port and adjust the proxy and health check URL. The existing local `.env` and development database remain separate.

PostgreSQL initializes a dedicated application role on the first start with an empty volume. The API applies the idempotent schema after PostgreSQL is healthy. It runs as the unprivileged Node user. Only the API has a host port. PostgreSQL uses the internal Compose network and the `pgdata` volume. Changing environment passwords alone does not update roles in an existing database.

### Public routing

1. Point an API hostname to the VPS. Configure an HTTPS certificate and reverse proxy on the host. For Nginx, place this location in the HTTPS server block. Preserve the `/api` path.

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3081;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

2. For the Vercel project use Vite, `npm run build`, and output directory `dist`. The root `vercel.json` includes the rewrite below. For a separate deployment, replace the destination with your own API hostname before deploying. Keep database credentials exclusively on the VPS.

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://api.sweety.muzammil.live/api/:path*" }
  ]
}
```

3. Check `/api/health` through Vercel and sign in over HTTPS. Confirm the session survives refreshing the page, then sign out. The production cookie is secure and HTTP-only. Use fictional data for the assessment.

### Operations

Both containers have an `unless-stopped` restart policy. Health checks report readiness. A failing health check alone does not trigger a restart. Enable Docker at boot. For updates rebuild with the same Compose command and the same project name. Keep the PostgreSQL major version fixed until a planned database migration.

```sh
docker compose --env-file .env.docker logs --tail=100 api
docker compose --env-file .env.docker exec api node server/seed.ts
docker compose --env-file .env.docker stop
docker compose --env-file .env.docker start
```

Seeding is optional and prints the generated demo password on the first run. Keep backups outside the repository and test restoration. A named volume survives normal container replacement, but deleting it removes the data. Do not use `down -v` on a deployment.
