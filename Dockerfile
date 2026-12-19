FROM --platform=$BUILDPLATFORM oven/bun:1.4.5-slim AS build
WORKDIR /src
COPY package.json bun.lock bunfig.toml tsconfig*.json ./
COPY packages/ ./packages/
RUN bun install --frozen-lockfile --ignore-scripts
RUN bun build packages/demo-server/src/index.ts --target=bun --outfile=/out/server.js

FROM oven/bun:1.4.5-slim
WORKDIR /app
COPY --from=build /out/server.js ./
ENV NODE_ENV=production PORT=8080
USER bun
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD ["bun", "-e", "const r = await fetch('http://127.0.0.1:' + process.env.PORT + '/health'); if (!r.ok || (await r.json()).status !== 'ok') process.exit(1)"]
CMD ["bun", "--no-install", "server.js"]
