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
  secrets: {
    token: {
      name: "GitHub API Token",
      required: true,
    },
  },
  url: "https://github.com/",
  suggestRoutePath: "/ghcr/tag/:owner/:image",
  actions: async (ctx) => {
    const { owner, image, arch } = ctx.params;
    const { token } = ctx.secrets;

    const imageFullName = `${owner}/${image}`;
    const imageAPIName = image;

    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
    };

    // Fetch package metadata first to determine whether to use orgs or users route
    let homePageUrl: string;
    let routeType: "orgs" | "users";
    try {
      const metadata = MetadataSchema.parse(
        await ofetch(`https://api.github.com/orgs/${owner}/packages/container/${imageAPIName}`, {
          headers,
        }),
      );
      homePageUrl = metadata.html_url;
      routeType = "orgs";
    } catch {
      try {
        const metadata = MetadataSchema.parse(
          await ofetch(`https://api.github.com/users/${owner}/packages/container/${imageAPIName}`, {
            headers,
          }),
        );
        homePageUrl = metadata.html_url;
        routeType = "users";
      } catch {
        throw new Error(
          `Failed to fetch package metadata for ${imageFullName}. Make sure the package exists and is accessible.`,
        );
      }
    }

    // Fetch versions list using the determined route type
    const versions = VersionsSchema.parse(
      await ofetch(
        `https://api.github.com/${routeType}/${owner}/packages/container/${imageAPIName}/versions?per_page=100`,
        {
          headers,
        },
      ),
    );

    // Filter versions that have tags and create an item for each tag
    const items = versions
      .filter((version) => version.metadata?.container?.tags && version.metadata.container.tags.length > 0)
      .flatMap((version) => {
        const tags = version.metadata!.container!.tags!;

        return tags.map((tagName) => {
          const contentParts: string[] = [
            `<p><strong>Tag:</strong> ${tagName}</p>`,
            `<p><strong>Version ID:</strong> ${version.id}</p>`,
          ];

          const textParts: string[] = [`Tag: ${tagName}`, `Version ID: ${version.id}`];

          if (version.created_at) {
            contentParts.push(`<p><strong>Created:</strong> ${new Date(version.created_at).toLocaleString()}</p>`);
            textParts.push(`Created: ${new Date(version.created_at).toLocaleString()}`);
          }

          if (version.updated_at) {
            contentParts.push(`<p><strong>Updated:</strong> ${new Date(version.updated_at).toLocaleString()}</p>`);
            textParts.push(`Updated: ${new Date(version.updated_at).toLocaleString()}`);
          }

          const url = version.html_url + "?tag=" + tagName;

          return {
            id: `${version.id}-${encodeURIComponent(tagName)}`,
            title: tagName,
            url,
            contentHtml: contentParts.join(""),
            contentText: textParts.join("\n"),
            datePublished: version.created_at ? new Date(version.created_at) : new Date(),
            dateModified: version.updated_at ? new Date(version.updated_at) : new Date(),
            _versionId: version.id,
            _allTags: tags,
          };
        });
      });

    return {
      feed: {
        title: `ghcr.io/${imageFullName} tags${arch ? ` (${arch})` : ""}`,
        homePageUrl,
        _ownerType: routeType,
      },
      items,
    };
  },
});

const MetadataSchema = z.object({
  html_url: z.string(),
});

const VersionsSchema = z.array(
  z.object({
    id: z.number(),
    name: z.string(),
    url: z.string(),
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
