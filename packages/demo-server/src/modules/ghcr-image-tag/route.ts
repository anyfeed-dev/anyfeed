import { defineRoute } from "@anyfeed/platform";
import { ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "Latest tags for image on GitHub Container Registry",
  params: {
    owner: {
      name: "Owner",
      type: "string",
      required: true,
      description: "GitHub username or organization name",
    },
    image: {
      name: "Image name",
      type: "string",
      required: true,
      description: "Container image name (package name)",
    },
    arch: {
      name: "Architecture",
      type: "string",
      description: "The architecture of the image; default: all architectures",
      placeholder: "amd64 / arm64",
    },
  },
  url: "https://github.com/",
  suggestRoutePath: "/ghcr/tag/:owner/:image",
  actions: async (ctx) => {
    const { owner, image, arch } = ctx.params;

    const homePageUrl = `https://github.com/${owner}?tab=packages`;
    const imageFullName = `${owner}/${image}`;
    const imageAPIName = image;

    // 尝试先获取组织包，如果失败则尝试用户包
    let versions: z.infer<typeof VersionsSchema>;
    try {
      versions = VersionsSchema.parse(
        await ofetch(`https://api.github.com/orgs/${owner}/packages/container/${imageAPIName}/versions`, {
          headers: {
            Accept: "application/vnd.github+json",
          },
        }),
      );
    } catch {
      // 如果组织包不存在，尝试用户包
      try {
        versions = VersionsSchema.parse(
          await ofetch(`https://api.github.com/users/${owner}/packages/container/${imageAPIName}/versions`, {
            headers: {
              Accept: "application/vnd.github+json",
            },
          }),
        );
      } catch {
        // 如果都失败，抛出更清晰的错误
        throw new Error(
          `Failed to fetch package versions for ${imageFullName}. Make sure the package exists and is accessible.`,
        );
      }
    }

    // 获取包元数据（用于描述）
    let description = "";
    try {
      const metadata = MetadataSchema.parse(
        await ofetch(`https://api.github.com/orgs/${owner}/packages/container/${imageAPIName}`, {
          headers: {
            Accept: "application/vnd.github+json",
          },
        }),
      );
      description = metadata.description || "";
    } catch {
      try {
        const metadata = MetadataSchema.parse(
          await ofetch(`https://api.github.com/users/${owner}/packages/container/${imageAPIName}`, {
            headers: {
              Accept: "application/vnd.github+json",
            },
          }),
        );
        description = metadata.description || "";
      } catch {
        // 如果获取元数据失败，使用默认描述
        description = `Container image ${imageFullName} on GitHub Container Registry`;
      }
    }

    const items = versions.map((version) => {
      const tags = version.metadata?.container?.tags || [version.name];
      const tagName = tags[0] || version.name;
      const tagUrl =
        version.package_html_url || `https://github.com/${owner}?tab=packages&package_name=${imageAPIName}`;

      const contentParts: string[] = [
        `<p><strong>Tag:</strong> ${tagName}</p>`,
        `<p><strong>Version ID:</strong> ${version.id}</p>`,
        `<p><strong>Status:</strong> ${version.package_html_url ? "Published" : "Unknown"}</p>`,
      ];

      const textParts: string[] = [
        `Tag: ${tagName}`,
        `Version ID: ${version.id}`,
        `Status: ${version.package_html_url ? "Published" : "Unknown"}`,
      ];

      if (tags.length > 1) {
        contentParts.push(`<p><strong>All Tags:</strong> ${tags.join(", ")}</p>`);
        textParts.push(`All Tags: ${tags.join(", ")}`);
      }

      if (version.created_at) {
        contentParts.push(`<p><strong>Created:</strong> ${new Date(version.created_at).toLocaleString()}</p>`);
        textParts.push(`Created: ${new Date(version.created_at).toLocaleString()}`);
      }

      if (version.updated_at) {
        contentParts.push(`<p><strong>Updated:</strong> ${new Date(version.updated_at).toLocaleString()}</p>`);
        textParts.push(`Updated: ${new Date(version.updated_at).toLocaleString()}`);
      }

      return {
        id: version.id.toString(),
        title: tagName,
        url: tagUrl,
        contentHtml: contentParts.join(""),
        contentText: textParts.join("\n"),
        datePublished: version.created_at ? new Date(version.created_at) : new Date(),
        dateModified: version.updated_at ? new Date(version.updated_at) : new Date(),
      };
    });

    return {
      feed: {
        title: `ghcr.io/${imageFullName} tags${arch ? ` (${arch})` : ""}`,
        description,
        homePageUrl,
      },
      items,
    };
  },
});

const MetadataSchema = z.object({
  description: z.string().nullable().optional(),
});

const VersionsSchema = z.array(
  z.object({
    id: z.number(),
    name: z.string(),
    url: z.string(),
    package_html_url: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
    html_url: z.string(),
    metadata: z
      .object({
        container: z
          .object({
            tags: z.array(z.string()).optional(),
          })
          .optional(),
      })
      .optional(),
  }),
);
