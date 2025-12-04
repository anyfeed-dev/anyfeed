import { Elysia } from "elysia";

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
  })
  .listen(PORT);

console.log(`🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`);
