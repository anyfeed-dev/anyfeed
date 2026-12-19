# Anyfeed

Anyfeed turns npm and Cargo releases, GitHub activity, container tags and V2EX topics
into Atom and JSON Feed subscriptions. The bundled server registers eight modules.

## Run from source

Run these commands from the repository root with Bun 1.4.5. The workspace build
uses pkgroll. If Node.js is unavailable, use `bun --bun run build-all` to run
the build tools with Bun.

```sh
bun install --frozen-lockfile
bun run check-all
bun run build-all
bun packages/demo-server/dist/index.js
```

The server listens on port 3000 by default. Run `bun --hot packages/demo-server/src/index.ts`
for local development. Both commands read a root `.env` when run from the repository root.

## Run with Docker

Build and load the Linux amd64 image into the local Docker engine. Omit both
`--platform` flags to build and run for the host architecture.

```sh
docker buildx build --platform linux/amd64 --load -t anyfeed:local .
docker run --rm --platform linux/amd64 -p 127.0.0.1:8080:8080 anyfeed:local
```

In another terminal, check the service and request a feed. Use port 3000 for
the source commands above.

```sh
curl -fsS http://localhost:8080/health
curl -fsS http://localhost:8080/_/modules
curl -fsS http://localhost:8080/npm/version/is-number.json
curl -fsS http://localhost:8080/npm/version/is-number.atom
```

See [subscription examples](docs/index.mdx) for scoped packages and dynamic requests.
The [Dynamic API design](docs/dynamic-api-spec.md) also describes planned features.
The running server supports a single module source and an optional output limit.

## Runtime configuration

Public npm feeds work without a token or Redis. To override settings, copy
[.env.example](.env.example) to `.env` and uncomment the values you need.
For Docker, pass `--env-file .env` before the image name. Use a Redis hostname
reachable from the container. Keep credentials out of the build context.

| Variable | Purpose |
| --- | --- |
| `PORT` | Listening port. Defaults to 3000 from source and 8080 in Docker. Match the container side of the port mapping to this value. |
| `CACHE_REDIS_URI` | Redis connection URI. Omit to disable caching. |
| `CACHE_EXPIRE` | Cache lifetime in seconds, default 300 when Redis is enabled. |
| `GITHUB_TOKEN` | Required for GHCR tags, optional for GitHub releases, tags and commits. |
| `V2EX_TOKEN` | Bearer token for the V2EX API. |

## License

[MIT](LICENSE)
