import { defineRoute } from "@anyfeed/platform";
import { ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "Cargo Crate Versions",
  params: {
    crate: {
      name: "Crate Name",
      type: "string",
      required: true,
      description: "Rust crate name on crates.io",
    },
  },
  url: "https://crates.io/",
  suggestRoutePath: "/cargo/version/:crate",
  actions: async (ctx) => {
    const { crate: crateName } = ctx.params;

    const homePageUrl = `https://crates.io/crates/${crateName}`;

    // crates.io requires a User-Agent header
    const headers = {
      "User-Agent": "anyfeed/1.0 (https://github.com/user/anyfeed)",
    };

    // Fetch crate metadata
    const crateInfo = CrateSchema.parse(await ofetch(`https://crates.io/api/v1/crates/${crateName}`, { headers }));

    const { crate, versions } = crateInfo;

    const items = versions.map((v) => {
      const versionUrl = `https://crates.io/crates/${crateName}/${v.num}`;

      const contentParts: string[] = [];
      const textParts: string[] = [];

      // Version
      contentParts.push(`<p><strong>Version:</strong> <code>${v.num}</code></p>`);
      textParts.push(`Version: ${v.num}`);

      // Published date
      const publishedDate = new Date(v.created_at);
      contentParts.push(`<p><strong>Published:</strong> ${publishedDate.toLocaleString()}</p>`);
      textParts.push(`Published: ${publishedDate.toLocaleString()}`);

      // Yanked status
      if (v.yanked) {
        contentParts.push(`<p><strong>⚠️ Yanked</strong></p>`);
        textParts.push(`⚠️ Yanked`);
      }

      // Downloads
      contentParts.push(`<p><strong>Downloads:</strong> ${v.downloads.toLocaleString()}</p>`);
      textParts.push(`Downloads: ${v.downloads.toLocaleString()}`);

      // Rust version
      if (v.rust_version) {
        contentParts.push(`<p><strong>MSRV:</strong> ${v.rust_version}</p>`);
        textParts.push(`MSRV: ${v.rust_version}`);
      }

      // License
      if (v.license) {
        contentParts.push(`<p><strong>License:</strong> ${v.license}</p>`);
        textParts.push(`License: ${v.license}`);
      }

      // Crate size
      if (v.crate_size) {
        const sizeStr = formatBytes(v.crate_size);
        contentParts.push(`<p><strong>Size:</strong> ${sizeStr}</p>`);
        textParts.push(`Size: ${sizeStr}`);
      }

      // Download link
      if (v.dl_path) {
        const downloadUrl = `https://crates.io${v.dl_path}`;
        contentParts.push(`<hr/><p><a href="${downloadUrl}">Download .crate</a></p>`);
        textParts.push(`\nDownload: ${downloadUrl}`);
      }

      return {
        id: v.id.toString(),
        title: `${crateName}@${v.num}`,
        url: versionUrl,
        contentHtml: contentParts.join(""),
        contentText: textParts.join("\n"),
        datePublished: publishedDate,
        _version: v.num,
        _yanked: v.yanked,
        _downloads: v.downloads,
        _license: v.license,
      };
    });

    return {
      feed: {
        title: `${crateName} versions`,
        description: crate.description || undefined,
        homePageUrl,
        _crateName: crateName,
        _totalDownloads: crate.downloads,
      },
      items,
    };
  },
});

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`;
}

const CrateSchema = z.object({
  crate: z.object({
    id: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    downloads: z.number(),
    homepage: z.string().nullable().optional(),
    repository: z.string().nullable().optional(),
    documentation: z.string().nullable().optional(),
  }),
  versions: z.array(
    z.object({
      id: z.number(),
      num: z.string(),
      yanked: z.boolean(),
      created_at: z.string(),
      downloads: z.number(),
      license: z.string().nullable(),
      rust_version: z.string().nullable().optional(),
      crate_size: z.number().nullable().optional(),
      dl_path: z.string(),
    }),
  ),
});
