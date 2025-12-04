import { Elysia } from "elysia";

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
  })
  .listen(3000);

console.log(`🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`);

export default app;
