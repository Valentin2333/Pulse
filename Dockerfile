# syntax=docker/dockerfile:1
# Pulse container image for local Kubernetes (kind/minikube). Vercel does not use this file.
# Build: docker build -t pulse:local .

# ---- deps: install exact dependencies from the lockfile ----
FROM node:24-alpine AS deps
# Some native Node packages expect glibc; this shim keeps them working on Alpine.
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- build: produce the standalone Next.js server ----
FROM node:24-alpine AS build
WORKDIR /app
# NEXT_PUBLIC_* values are inlined into the bundle at build time. Leave empty for fixture mode.
# Only the public anon key belongs here; server secrets are passed at runtime, never baked in.
ARG NEXT_PUBLIC_SUPABASE_URL=""
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY=""
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The repo has no public/ folder today; create it so the runner's COPY never fails.
RUN mkdir -p public && BUILD_STANDALONE=1 npm run build

# ---- runner: minimal runtime image ----
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
# standalone/ holds server.js plus only the node_modules it traced; static assets and public/
# are not included in it and must be copied next to it.
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public
# Next writes its image/fetch cache here at runtime (Kubernetes mounts an emptyDir over it).
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next/cache
USER 1001
EXPOSE 3000
# Plain node fetch, so no curl/wget dependency in the image.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
