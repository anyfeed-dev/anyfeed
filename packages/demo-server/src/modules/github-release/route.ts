import { defineRoute } from "@anyfeed/platform";
import { ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "GitHub Releases",
  params: {
    owner: {
      name: "Owner",
      type: "string",
      required: true,
      description: "GitHub username or organization name",
    },
    repo: {
      name: "Repository",
      type: "string",
      required: true,
      description: "Repository name",
    },
    ignorePreRelease: {
      name: "Ignore Pre-Release",
      type: "boolean",
      description: "Ignore pre-release versions",
    },
  },
  secrets: {
    token: {
      name: "GitHub API Token",
      description: "Optional, but recommended for higher rate limits",
    },
  },
  url: "https://github.com/",
  suggestRoutePath: "/github/release/:owner/:repo",
  actions: async (ctx) => {
    const { owner, repo, ignorePreRelease } = ctx.params;
    const { token } = ctx.secrets;

    const repoFullName = `${owner}/${repo}`;
    const homePageUrl = `https://github.com/${repoFullName}/releases`;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // Fetch repository info for description
    const repoInfo = RepoSchema.parse(await ofetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }));

    // Fetch releases
    const releases = ReleasesSchema.parse(
      await ofetch(`https://api.github.com/repos/${owner}/${repo}/releases?per_page=100`, { headers }),
    );

    // Filter releases based on options
    let filteredReleases = releases;

    if (ignorePreRelease) {
      filteredReleases = filteredReleases.filter((release) => !release.prerelease);
    }

    const items = filteredReleases.map((release) => {
      const contentParts: string[] = [];
      const textParts: string[] = [];

      // Tag name
      contentParts.push(`<p><strong>Tag:</strong> <code>${release.tag_name}</code></p>`);
      textParts.push(`Tag: ${release.tag_name}`);

      // Pre-release badge
      if (release.prerelease) {
        contentParts.push(`<p><strong>⚠️ Pre-release</strong></p>`);
        textParts.push(`⚠️ Pre-release`);
      }

      // Author
      if (release.author) {
        contentParts.push(
          `<p><strong>Author:</strong> <a href="${release.author.html_url}">${release.author.login}</a></p>`,
        );
        textParts.push(`Author: ${release.author.login}`);
      }

      // Release body (description)
      if (release.body) {
        contentParts.push(`<hr/><div>${escapeHtml(release.body)}</div>`);
        textParts.push(`\n${release.body}`);
      }

      // Assets
      if (release.assets && release.assets.length > 0) {
        contentParts.push(`<hr/><p><strong>Assets (${release.assets.length}):</strong></p><ul>`);
        textParts.push(`\nAssets (${release.assets.length}):`);

        for (const asset of release.assets) {
          const sizeStr = formatBytes(asset.size);
          const downloadCount = asset.download_count.toLocaleString();
          contentParts.push(
            `<li><a href="${asset.browser_download_url}">${asset.name}</a> (${sizeStr}, ${downloadCount} downloads)</li>`,
          );
          textParts.push(`  - ${asset.name} (${sizeStr}, ${downloadCount} downloads)`);
        }
        contentParts.push("</ul>");
      }

      return {
        id: release.id.toString(),
        title: release.name || release.tag_name,
        url: release.html_url,
        contentHtml: contentParts.join(""),
        contentText: textParts.join("\n"),
        datePublished: new Date(release.published_at || release.created_at),
        dateModified: release.published_at ? new Date(release.published_at) : undefined,
        _tagName: release.tag_name,
        _prerelease: release.prerelease,
        _draft: release.draft,
        _author: release.author?.login,
        _assetsCount: release.assets?.length ?? 0,
      };
    });

    return {
      feed: {
        title: `${repoFullName} Releases`,
        description: repoInfo.description || undefined,
        homePageUrl,
        _repoFullName: repoFullName,
        _stargazersCount: repoInfo.stargazers_count,
      },
      items,
    };
  },
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
    .replace(/\n/g, "<br/>");
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`;
}

const RepoSchema = z.object({
  description: z.string().nullable(),
  stargazers_count: z.number(),
});

const ReleasesSchema = z.array(
  z.object({
    id: z.number(),
    tag_name: z.string(),
    name: z.string().nullable(),
    body: z.string().nullable(),
    draft: z.boolean(),
    prerelease: z.boolean(),
    html_url: z.string(),
    created_at: z.string(),
    published_at: z.string().nullable(),
    author: z
      .object({
        login: z.string(),
        html_url: z.string(),
      })
      .nullable(),
    assets: z
      .array(
        z.object({
          name: z.string(),
          size: z.number(),
          download_count: z.number(),
          browser_download_url: z.string(),
        }),
      )
      .optional(),
  }),
);
