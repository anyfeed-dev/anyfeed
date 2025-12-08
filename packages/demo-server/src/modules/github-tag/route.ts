import { defineRoute } from "@anyfeed/platform";
import { ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "GitHub Tags",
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
  },
  secrets: {
    token: {
      name: "GitHub API Token",
      description: "Optional, but recommended for higher rate limits",
    },
  },
  url: "https://github.com/",
  suggestRoutePath: "/github/tag/:owner/:repo",
  actions: async (ctx) => {
    const { owner, repo } = ctx.params;
    const { token } = ctx.secrets;

    const repoFullName = `${owner}/${repo}`;
    const homePageUrl = `https://github.com/${repoFullName}/tags`;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // Fetch repository info for description
    const repoInfo = RepoSchema.parse(await ofetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }));

    // Fetch tags
    const tags = TagsSchema.parse(
      await ofetch(`https://api.github.com/repos/${owner}/${repo}/tags?per_page=100`, { headers }),
    );

    // Fetch commit details to get dates (batch the first 100 tags' commits)
    const commitShas = tags.map((tag) => tag.commit.sha);
    const commitsMap = new Map<string, { date: string; message: string; author: string }>();

    // Fetch commits in parallel (limited to avoid rate limits)
    const commitPromises = commitShas.slice(0, 100).map(async (sha) => {
      try {
        const commit = CommitSchema.parse(
          await ofetch(`https://api.github.com/repos/${owner}/${repo}/commits/${sha}`, { headers }),
        );
        commitsMap.set(sha, {
          date: commit.commit.committer.date,
          message: commit.commit.message,
          author: commit.commit.author.name,
        });
      } catch {
        // Ignore errors for individual commits
      }
    });

    await Promise.all(commitPromises);

    const items = tags.map((tag) => {
      const commitInfo = commitsMap.get(tag.commit.sha);
      const tagUrl = `https://github.com/${repoFullName}/releases/tag/${tag.name}`;

      const contentParts: string[] = [];
      const textParts: string[] = [];

      // Tag name
      contentParts.push(`<p><strong>Tag:</strong> <code>${tag.name}</code></p>`);
      textParts.push(`Tag: ${tag.name}`);

      // Commit SHA
      const shortSha = tag.commit.sha.slice(0, 7);
      contentParts.push(
        `<p><strong>Commit:</strong> <a href="https://github.com/${repoFullName}/commit/${tag.commit.sha}"><code>${shortSha}</code></a></p>`,
      );
      textParts.push(`Commit: ${shortSha}`);

      // Author
      if (commitInfo?.author) {
        contentParts.push(`<p><strong>Author:</strong> ${commitInfo.author}</p>`);
        textParts.push(`Author: ${commitInfo.author}`);
      }

      // Commit message
      if (commitInfo?.message) {
        const firstLine = commitInfo.message.split("\n")[0];
        contentParts.push(`<p><strong>Message:</strong> ${escapeHtml(firstLine ?? "")}</p>`);
        textParts.push(`Message: ${firstLine}`);
      }

      // Download links
      contentParts.push(`<hr/><p><strong>Downloads:</strong></p><ul>`);
      contentParts.push(`<li><a href="${tag.zipball_url}">ZIP Archive</a></li>`);
      contentParts.push(`<li><a href="${tag.tarball_url}">TAR.GZ Archive</a></li>`);
      contentParts.push("</ul>");
      textParts.push(`\nDownloads:`);
      textParts.push(`  - ZIP: ${tag.zipball_url}`);
      textParts.push(`  - TAR.GZ: ${tag.tarball_url}`);

      return {
        id: tag.commit.sha,
        title: tag.name,
        url: tagUrl,
        contentHtml: contentParts.join(""),
        contentText: textParts.join("\n"),
        datePublished: commitInfo?.date ? new Date(commitInfo.date) : undefined,
        _commitSha: tag.commit.sha,
        _author: commitInfo?.author,
      };
    });

    return {
      feed: {
        title: `${repoFullName} Tags`,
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
    .replace(/'/g, "&#039;");
}

const RepoSchema = z.object({
  description: z.string().nullable(),
  stargazers_count: z.number(),
});

const TagsSchema = z.array(
  z.object({
    name: z.string(),
    zipball_url: z.string(),
    tarball_url: z.string(),
    commit: z.object({
      sha: z.string(),
      url: z.string(),
    }),
  }),
);

const CommitSchema = z.object({
  commit: z.object({
    message: z.string(),
    author: z.object({
      name: z.string(),
      date: z.string(),
    }),
    committer: z.object({
      name: z.string(),
      date: z.string(),
    }),
  }),
});
