import { Elysia } from "elysia";
import dockerImageTagRoute from "./modules/docker-image-tag/route";
import { printRegisteredRoutes } from "./print";
import { loadRoutesFromDynamicModules } from "./register-dynamic-module";

const PORT = Number.parseInt(process.env.PORT ?? "3000", 10);

const app = new Elysia()
  .get("/", () => {
    return {
      message: "Anyfeed Demo Server",
      version: "0.1.0",
    };
  })
  .get("/health", () => {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  });

const registeredRoutes = loadRoutesFromDynamicModules(app, (register) => {
  register(dockerImageTagRoute, {
    path: "/docker/:image",
  });
});

app.listen(PORT);

console.log(`🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`);
printRegisteredRoutes(registeredRoutes);

export default app;
