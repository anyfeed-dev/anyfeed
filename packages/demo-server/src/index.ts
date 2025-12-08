import { Hono } from "hono";
import cargoVersionRoute from "./modules/cargo-version/route";
import dockerImageTagRoute from "./modules/dockerhub-image-tag/route";
import ghcrImageTagRoute from "./modules/ghcr-image-tag/route";
import githubCommitRoute from "./modules/github-commit/route";
import githubReleaseRoute from "./modules/github-release/route";
import githubTagRoute from "./modules/github-tag/route";
import npmVersionRoute from "./modules/npm-version/route";
import { printRegisteredRoutes } from "./print";
import { getPathForRouteMatching, loadRoutesFromDynamicModules } from "./register-dynamic-module";

const PORT = Number.parseInt(process.env.PORT ?? "3000", 10);

const app = new Hono({
  getPath: (req) => getPathForRouteMatching(req),
})
  .get("/", (c) => {
    return c.json({
      message: "Anyfeed Demo Server",
      version: "0.1.0",
    });
  })
  .get("/health", (c) => {
    return c.json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  });

const registeredRoutes = loadRoutesFromDynamicModules(app, (register) => {
  register(dockerImageTagRoute, {
    path: dockerImageTagRoute.suggestRoutePath,
  });
  register(ghcrImageTagRoute, {
    path: ghcrImageTagRoute.suggestRoutePath,
    secrets: {
      token: process.env.GITHUB_TOKEN!,
    },
  });
  register(githubReleaseRoute, {
    path: githubReleaseRoute.suggestRoutePath,
    ...(process.env.GITHUB_TOKEN && { secrets: { token: process.env.GITHUB_TOKEN } }),
  });
  register(githubTagRoute, {
    path: githubTagRoute.suggestRoutePath,
    ...(process.env.GITHUB_TOKEN && { secrets: { token: process.env.GITHUB_TOKEN } }),
  });
  register(githubCommitRoute, {
    path: githubCommitRoute.suggestRoutePath,
    ...(process.env.GITHUB_TOKEN && { secrets: { token: process.env.GITHUB_TOKEN } }),
  });
  register(npmVersionRoute, {
    path: "/npm/version/:package",
  });
  register(npmVersionRoute, {
    path: "/npm/version/:org/:package",
  });
  register(cargoVersionRoute, {
    path: cargoVersionRoute.suggestRoutePath,
  });
});

Bun.serve({
  port: PORT,
  fetch: app.fetch,
});

console.log(`🚀 Hono server is running at http://localhost:${PORT}`);
printRegisteredRoutes(registeredRoutes);
