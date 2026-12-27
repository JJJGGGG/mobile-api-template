# Build from the repo root:
#   docker build -f apps/api/Dockerfile -t myapp-api .
#
# The image is pinned by digest, so base-image security updates arrive only when the digest is bumped
# (apps/api/CLAUDE.md). Both stages use the same one.

# The bundle doesn't depend on the CPU, so this stage runs on the build machine's own platform.
FROM --platform=$BUILDPLATFORM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS build
WORKDIR /repo
# npm checks the lockfile against every workspace, so each manifest is needed: add new ones here.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/contracts/package.json packages/contracts/
# No install scripts: the root `prepare` runs husky, which a build has no use for.
RUN npm ci --ignore-scripts --workspace @myapp/api

# packages/contracts exports TypeScript source, so its code goes into the bundle with the API's.
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY apps/api apps/api
WORKDIR /repo/apps/api
RUN node scripts/build.mjs

# Only the bundle: no node_modules, sources or sourcemap. Migrations don't run from this image.
FROM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /repo/apps/api/dist/main.mjs ./
USER 10001:10001
EXPOSE 3000
CMD ["node", "main.mjs"]
