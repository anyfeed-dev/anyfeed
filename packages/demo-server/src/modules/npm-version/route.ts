import { defineRoute } from "@anyfeed/platform";
import { escapeHtml, ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "NPM Package Versions",
  params: {
    org: {
      name: "Organization",
      type: "string",
      description: "NPM organization/scope (with @, e.g. '@babel' for @babel/core)",
    },
    package: {
      name: "Package Name",
      type: "string",
      required: true,
      description: "NPM package name",
    },
  },
  url: "https://www.npmjs.com/",
  suggestRoutePath: "/npm/version/:org/:package",
  actions: async (ctx) => {
    const { org, package: pkg } = ctx.params;

    // Build full package name: @org/package or just package
    // org already contains @ prefix when provided (e.g. '@babel')
    // Empty string or '_' means no org (regular package)
    const hasOrg = org && org !== "_";
    const packageName = hasOrg ? `${org}/${pkg}` : pkg;
    // Encode for npm registry API
    const encodedPackageName = packageName.replace("/", "%2F");
    const metadata = await ofetch(`https://registry.npmjs.org/${encodedPackageName}`);
    return buildNpmFeed(packageName, metadata);
  },
});

export function buildNpmFeed(packageName: string, metadata: unknown) {
  const packageInfo = PackageSchema.parse(metadata);
  const homePageUrl = `https://www.npmjs.com/package/${packageName}`;

  // Get all versions sorted by publish time (newest first)
  const versions = Object.entries(packageInfo.time)
    .filter(([key]) => key !== "created" && key !== "modified")
    .map(([version, time]) => ({
      version,
      time: new Date(time),
      info: packageInfo.versions[version],
    }))
    .sort((a, b) => b.time.getTime() - a.time.getTime());

  const items = versions.map((v) => {
    const versionUrl = `https://www.npmjs.com/package/${packageName}/v/${v.version}`;

    const contentParts: string[] = [];
    const textParts: string[] = [];

    // Version
    contentParts.push(`<p><strong>Version:</strong> <code>${v.version}</code></p>`);
    textParts.push(`Version: ${v.version}`);

    // Published date
    contentParts.push(`<p><strong>Published:</strong> ${v.time.toLocaleString()}</p>`);
    textParts.push(`Published: ${v.time.toLocaleString()}`);

    // Description
    if (v.info?.description) {
      contentParts.push(`<p><strong>Description:</strong> ${escapeHtml(v.info.description)}</p>`);
      textParts.push(`Description: ${v.info.description}`);
    }

    // Dependencies count
    const depsCount = v.info?.dependencies ? Object.keys(v.info.dependencies).length : 0;
    const devDepsCount = v.info?.devDependencies ? Object.keys(v.info.devDependencies).length : 0;
    if (depsCount > 0 || devDepsCount > 0) {
      contentParts.push(`<p><strong>Dependencies:</strong> ${depsCount} / Dev: ${devDepsCount}</p>`);
      textParts.push(`Dependencies: ${depsCount} / Dev: ${devDepsCount}`);
    }

    // Node engine (engines can be object or array in old packages)
    const engines = v.info?.engines;
    if (engines && typeof engines === "object" && !Array.isArray(engines) && "node" in engines) {
      const nodeVersion = (engines as { node?: string }).node;
      if (nodeVersion) {
        contentParts.push(`<p><strong>Node:</strong> ${nodeVersion}</p>`);
        textParts.push(`Node: ${nodeVersion}`);
      }
    }

    // Tarball download link
    if (v.info?.dist?.tarball) {
      contentParts.push(`<hr/><p><a href="${v.info.dist.tarball}">Download tarball</a></p>`);
      textParts.push(`\nTarball: ${v.info.dist.tarball}`);
    }

    return {
      id: v.version,
      title: `${packageName}@${v.version}`,
      url: versionUrl,
      contentHtml: contentParts.join(""),
      contentText: textParts.join("\n"),
      datePublished: v.time,
      _version: v.version,
      _deprecated: v.info?.deprecated,
      _license: v.info?.license,
    };
  });

  return {
    feed: {
      title: `${packageName} versions`,
      description: packageInfo.description || undefined,
      homePageUrl,
      _packageName: packageName,
      _latestVersion: packageInfo["dist-tags"]?.latest,
    },
    items,
  };
}

const PackageSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  "dist-tags": z
    .object({
      latest: z.string().optional(),
    })
    .optional(),
  time: z.record(z.string(), z.string()),
  versions: z.record(
    z.string(),
    z
      .object({
        name: z.string(),
        version: z.string(),
        description: z.string().optional(),
        // Older releases used { type, url }. Optional metadata must not invalidate the whole history.
        license: z
          .union([z.string(), z.object({ type: z.string() }).transform((license) => license.type)])
          .optional()
          .catch(undefined),
        deprecated: z.string().optional(),
        dependencies: z.record(z.string(), z.string()).optional(),
        devDependencies: z.record(z.string(), z.string()).optional(),
        engines: z.unknown().optional(),
        dist: z
          .object({
            tarball: z.string().optional(),
            shasum: z.string().optional(),
          })
          .optional(),
      })
      .optional(),
  ),
});
