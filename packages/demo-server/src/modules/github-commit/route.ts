import { defineRoute } from "@anyfeed/platform";
import { ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "GitHub Commits",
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
  suggestRoutePath: "/github/commit/:owner/:repo",
  actions: async (ctx) => {
    const { owner, repo } = ctx.params;
    const { token } = ctx.secrets;

    const repoFullName = `${owner}/${repo}`;
    const homePageUrl = `https://github.com/${repoFullName}/commits`;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // Fetch repository info for description
    const repoInfo = RepoSchema.parse(await ofetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }));

    // Fetch commits
    const commits = CommitsSchema.parse(
      await ofetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=100`, { headers }),
    );

    const items = commits.map((commit) => {
      const shortSha = commit.sha.slice(0, 7);
      const commitUrl = commit.html_url;

      const contentParts: string[] = [];
      const textParts: string[] = [];

      // Commit SHA
      contentParts.push(`<p><strong>Commit:</strong> <code>${shortSha}</code></p>`);
      textParts.push(`Commit: ${shortSha}`);

      // Author
      if (commit.commit.author) {
        const authorName = commit.author?.login || commit.commit.author.name;
        const authorUrl = commit.author?.html_url;
        if (authorUrl) {
          contentParts.push(`<p><strong>Author:</strong> <a href="${authorUrl}">${authorName}</a></p>`);
        } else {
          contentParts.push(`<p><strong>Author:</strong> ${authorName}</p>`);
        }
        textParts.push(`Author: ${authorName}`);
      }

      // Commit date
      if (commit.commit.committer?.date) {
        const date = new Date(commit.commit.committer.date).toLocaleString();
        contentParts.push(`<p><strong>Date:</strong> ${date}</p>`);
        textParts.push(`Date: ${date}`);
      }

      // Full commit message
      const message = commit.commit.message;
      const [firstLine, ...restLines] = message.split("\n");
      if (restLines.length > 0 && restLines.some((l) => l.trim())) {
        contentParts.push(`<hr/><pre>${escapeHtml(message)}</pre>`);
        textParts.push(`\n${message}`);
      }

      // Stats if available
      if (commit.stats) {
        contentParts.push(
          `<p><strong>Stats:</strong> +${commit.stats.additions} / -${commit.stats.deletions} (${commit.stats.total} changes)</p>`,
        );
        textParts.push(`Stats: +${commit.stats.additions} / -${commit.stats.deletions}`);
      }

      return {
        id: commit.sha,
        title: firstLine || shortSha,
        url: commitUrl,
        contentHtml: contentParts.join(""),
        contentText: textParts.join("\n"),
        datePublished: commit.commit.committer?.date ? new Date(commit.commit.committer.date) : undefined,
        _sha: commit.sha,
        _author: commit.author?.login || commit.commit.author?.name,
        _committer: commit.committer?.login || commit.commit.committer?.name,
      };
    });

    return {
      feed: {
        title: `${repoFullName} Commits`,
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

const CommitsSchema = z.array(
  z.object({
    sha: z.string(),
    html_url: z.string(),
    commit: z.object({
      message: z.string(),
      author: z
        .object({
          name: z.string(),
          email: z.string(),
          date: z.string(),
        })
        .nullable(),
      committer: z
        .object({
          name: z.string(),
          email: z.string(),
          date: z.string(),
        })
        .nullable(),
    }),
    author: z
      .object({
        login: z.string(),
        html_url: z.string(),
      })
      .nullable(),
    committer: z
      .object({
        login: z.string(),
        html_url: z.string(),
      })
      .nullable(),
    stats: z
      .object({
        additions: z.number(),
        deletions: z.number(),
        total: z.number(),
      })
      .optional(),
  }),
);
