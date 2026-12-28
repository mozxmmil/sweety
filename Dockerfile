FROM node:24.18.0-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
# Install only the server's runtime dependencies from the shared lockfile.
RUN node -e "const fs=require('node:fs'), p=require('./package.json'); const api=['bcrypt','dotenv','express','pg','zod']; p.dependencies=Object.fromEntries(api.map(k=>[k,p.dependencies[k]])); delete p.devDependencies; fs.writeFileSync('package.json',JSON.stringify(p))" \
    && npm ci --omit=dev --no-audit --no-fund

FROM node:24.18.0-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY shared/readings.ts ./shared/
COPY server/app.ts server/auth.ts server/db.ts server/main.ts server/schema.sql server/seed.ts server/setup.ts ./server/
USER node
EXPOSE 3081
CMD ["sh", "-c", "node server/setup.ts && exec node server/main.ts"]
