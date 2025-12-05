import { Hono } from "hono";
import dockerImageTagRoute from "./modules/dockerhub-image-tag/route";
import ghcrImageTagRoute from "./modules/ghcr-image-tag/route";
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
});

Bun.serve({
  port: PORT,
  fetch: app.fetch,
});

console.log(`🚀 Hono server is running at http://localhost:${PORT}`);
printRegisteredRoutes(registeredRoutes);
