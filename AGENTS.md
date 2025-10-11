---
description: Bun-first workflow and workspace conventions for Anyfeed.
globs: "*.ts, *.tsx, *.html, *.css, *.js, *.jsx, package.json, bunfig.toml, tsconfig*.json"
alwaysApply: false
---

# Anyfeed Bun Workspace

This repository is a Bun-managed TypeScript workspace. Prefer Bun tooling for all package management, scripting, and runtime needs.

## Workspace Layout

- Root scripts (`package.json`) fan out to package-level builds/tests via `bun run --filter`.
- Packages live in `packages/*` and resolve via workspace paths:
  - `@anyfeed/types`
  - `@anyfeed/utils`
  - `@anyfeed/platform`
- CLI tooling lives in `packages/engine`; it bundles via `pkgroll` or `bun build`.
- Library packages (`types`, `utils`, `platform`) use `pkgroll` for distribution bundles, while TypeScript configs run in `noEmit` mode purely for type-checking.

## Bun Usage

- Use `bun install`, `bun run <script>`, and `bun test` instead of npm/pnpm/yarn equivalents.
- Execute scripts or entry points with `bun <file>`; avoid `node`, `ts-node`, or `vite`.
- Bun auto-loads `.env`, so skip extra dotenv wiring when possible.

### APIs & Libraries

- `Bun.serve()` covers HTTP/WebSocket usage—no Express required.
- Built-ins replace common Node packages: `bun:sqlite`, `Bun.redis`, `Bun.sql`, etc.
- Use `Bun.file` helpers for filesystem access and ``Bun.$`` for shelling out.

### Testing

```ts#index.test.ts
import { test, expect } from "bun:test";

test("hello world", () => {
  expect(1).toBe(1);
});
```

Run tests with `bun test`.

### Frontend Bundling

- HTML entry points can import `.tsx`, `.jsx`, `.js`, and `.css` directly; Bun will bundle/transpile.
- Start servers with `bun --hot ./index.ts` for live reload.

## Additional Notes

- Keep generated artifacts (`dist/`, `*.tsbuildinfo`, etc.) out of version control via `.gitignore`.
- When adding new packages, run `bun init` inside the package directory and register the project reference in `tsconfig.json`.
- Consistency matters: align scripts and dependency versions across packages to keep the workspace build clean.
- Before wrapping up any automated task, run `bun run check-all` to ensure formatting, linting, and builds remain healthy.
