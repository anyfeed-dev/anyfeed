import { Server } from "@anyfeed/server";
import cargoVersionRoute from "./modules/cargo-version/route";
import dockerImageTagRoute from "./modules/dockerhub-image-tag/route";
import ghcrImageTagRoute from "./modules/ghcr-image-tag/route";
import githubCommitRoute from "./modules/github-commit/route";
import githubReleaseRoute from "./modules/github-release/route";
import githubTagRoute from "./modules/github-tag/route";
import npmVersionRoute from "./modules/npm-version/route";

const PORT = Number.parseInt(process.env.PORT ?? "3000", 10);

const server = new Server({
  port: PORT,
  engine: process.env.CACHE_REDIS_URI
    ? {
        cache: {
          client: new Bun.RedisClient(process.env.CACHE_REDIS_URI),
          ttl: process.env.CACHE_EXPIRE ? Number(process.env.CACHE_EXPIRE) : undefined,
        },
      }
    : undefined,
});

server
  .register(dockerImageTagRoute, {
    id: "dockerhub-image-tag",
    path: dockerImageTagRoute.suggestRoutePath,
  })
  .register(ghcrImageTagRoute, {
    id: "ghcr-image-tag",
    path: ghcrImageTagRoute.suggestRoutePath,
    secrets: {
      token: process.env.GITHUB_TOKEN!,
    },
  })
  .register(githubReleaseRoute, {
    id: "github-release",
    path: githubReleaseRoute.suggestRoutePath,
    ...(process.env.GITHUB_TOKEN && { secrets: { token: process.env.GITHUB_TOKEN } }),
  })
  .register(githubTagRoute, {
    id: "github-tag",
    path: githubTagRoute.suggestRoutePath,
    ...(process.env.GITHUB_TOKEN && { secrets: { token: process.env.GITHUB_TOKEN } }),
  })
  .register(githubCommitRoute, {
    id: "github-commit",
    path: githubCommitRoute.suggestRoutePath,
    ...(process.env.GITHUB_TOKEN && { secrets: { token: process.env.GITHUB_TOKEN } }),
  })
  .register(npmVersionRoute, {
    id: "npm-version",
    path: "/npm/version/:package",
  })
  .register(npmVersionRoute, {
    id: "npm-version-scoped",
    path: "/npm/version/:org/:package",
  })
  .register(cargoVersionRoute, {
    id: "cargo-version",
    path: cargoVersionRoute.suggestRoutePath,
  });

server.start();
