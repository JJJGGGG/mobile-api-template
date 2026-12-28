# Build from the repo root:
#   docker build -f apps/api/Dockerfile -t api .
#
# The image is pinned by digest, so base-image security updates arrive only when the digest is bumped
# (apps/api/CLAUDE.md). Both FROM lines that name it use the same one.

# The dependencies of the build and migrate stages. The bundle doesn't depend on the CPU, and the
# migrate image runs on the machine that builds it, so both use the build machine's own platform.
FROM --platform=$BUILDPLATFORM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS deps
WORKDIR /repo
# npm checks the lockfile against every workspace, so each manifest is needed: add new ones here.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
# part:mobile
COPY apps/mobile/package.json apps/mobile/
# end:part
COPY packages/contracts/package.json packages/contracts/
# No install scripts: the root `prepare` runs husky, which a build has no use for.
RUN npm ci --ignore-scripts --workspace @app/api

FROM deps AS build
# packages/contracts exports TypeScript source, so its code goes into the bundle with the API's.
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY apps/api apps/api
WORKDIR /repo/apps/api
RUN node scripts/build.mjs

# Runs the migrations against the local database, for docker-compose.yml. Never deployed.
FROM deps AS migrate
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY apps/api apps/api
WORKDIR /repo/apps/api
USER node
CMD ["npm", "run", "db:migrate"]

# The production image, and the default target, so it stays last. Only the bundle: no node_modules,
# sources or sourcemap. Migrations don't run from it.
FROM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /repo/apps/api/dist/main.mjs ./
USER 10001:10001
EXPOSE 3000
CMD ["node", "main.mjs"]
