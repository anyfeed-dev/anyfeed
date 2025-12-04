import type { RegisteredRouteInfo } from "./register-dynamic-module";

/**
 * Print registered routes in a formatted table
 */
export function printRegisteredRoutes(routes: RegisteredRouteInfo[]): void {
  if (routes.length === 0) {
    console.log("\n📋 Registered Routes: (no routes registered)");
    console.log();
    return;
  }

  console.log("\n📋 Registered Routes:");

  // Calculate column widths
  const nameWidth = Math.max("Route Name".length, ...routes.map((r) => r.name.length));
  const pathWidth = Math.max("Path".length, ...routes.map((r) => r.path.length));
  const descWidth = Math.max("Description".length, ...routes.map((r) => (r.description || "-").length));

  // Table border characters
  const h = "─";
  const v = "│";
  const tl = "┌";
  const tr = "┐";
  const bl = "└";
  const br = "┘";
  const tm = "┬";
  const bm = "┴";
  const lm = "├";
  const rm = "┤";
  const mm = "┼";

  // Helper function to create horizontal line
  const hLine = (left: string, middle: string, right: string) =>
    left + h.repeat(nameWidth + 2) + middle + h.repeat(pathWidth + 2) + middle + h.repeat(descWidth + 2) + right;

  // Header
  console.log(hLine(tl, tm, tr));
  console.log(
    v +
      " Route Name".padEnd(nameWidth + 2) +
      v +
      " Path".padEnd(pathWidth + 2) +
      v +
      " Description".padEnd(descWidth + 2) +
      v,
  );
  console.log(hLine(lm, mm, rm));

  // Rows
  routes.forEach((route) => {
    console.log(
      v +
        ` ${route.name}`.padEnd(nameWidth + 2) +
        v +
        ` ${route.path}`.padEnd(pathWidth + 2) +
        v +
        ` ${route.description || "-"}`.padEnd(descWidth + 2) +
        v,
    );
  });

  // Footer
  console.log(hLine(bl, bm, br));
  console.log();
}
