import { defineRoute } from "@anyfeed/platform";
import { ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "Latest tags for image on Docker Hub",
  params: {
    owner: {
      name: "Image owner",
      type: "string",
      required: true,
      description: "For official images, use `_` or `library` as owner.",
    },
    image: {
      name: "Image name",
      type: "string",
      required: true,
    },
    arch: {
      name: "Architecture",
      type: "string",
      description: "The architecture of the image; default: all architectures",
      placeholder: "amd64 / arm64",
    },
  },
  url: "https://hub.docker.com/",
  suggestRoutePath: "/dockerhub/tag/:owner/:image",
  actions: async (ctx) => {
    const { owner, image, arch } = ctx.params;

    const isOfficial = owner === "_" || owner === "library";

    const homePageUrl = isOfficial ? `https://hub.docker.com/_/${image}` : `https://hub.docker.com/r/${owner}/${image}`;

    const imageFullName = isOfficial ? image : `${owner}/${image}`;
    const imageAPIName = isOfficial ? `library/${image}` : `${owner}/${image}`;

    const metadata = MetadataSchema.parse(await ofetch(`https://hub.docker.com/v2/repositories/${imageAPIName}`));
    const tags = TagsSchema.parse(
      await ofetch(`https://hub.docker.com/v2/repositories/${imageAPIName}/tags?page_size=100`),
    );

    const items = tags.results
      .filter((tag) => {
        // 如果指定了架构，过滤出包含该架构的 tags
        if (arch) {
          return tag.images.some((img) => img.architecture === arch);
        }
        return true;
      })
      .map((tag) => {
        const tagUrl = `https://hub.docker.com/layers/${imageAPIName}/${tag.name}`;
        const archImages = arch ? tag.images.filter((img) => img.architecture === arch) : tag.images;

        const contentParts: string[] = [
          `<p><strong>Tag:</strong> ${tag.name}</p>`,
          `<p><strong>Status:</strong> ${tag.tag_status}</p>`,
          `<p><strong>Media Type:</strong> ${tag.media_type}</p>`,
          `<p><strong>Full Size:</strong> ${(tag.full_size / 1024 / 1024).toFixed(2)} MB</p>`,
        ];

        const textParts: string[] = [
          `Tag: ${tag.name}`,
          `Status: ${tag.tag_status}`,
          `Media Type: ${tag.media_type}`,
          `Full Size: ${(tag.full_size / 1024 / 1024).toFixed(2)} MB`,
        ];

        const validImages = archImages.filter((img) => !(img.os === "unknown" && img.architecture === "unknown"));
        if (validImages.length > 0) {
          contentParts.push(`<p><strong>Images (${validImages.length}):</strong></p><ul>`);
          textParts.push(`\nImages (${validImages.length}):`);
          for (const img of validImages) {
            const imgInfo = `${img.os}/${img.architecture} - ${(img.size / 1024 / 1024).toFixed(2)} MB (Status: ${img.status})`;
            contentParts.push(`<li>${imgInfo}</li>`);
            textParts.push(`  - ${imgInfo}`);
          }
          contentParts.push("</ul>");
        }

        return {
          id: tag.id.toString(),
          title: tag.name,
          url: tagUrl,
          contentHtml: contentParts.join(""),
          contentText: textParts.join("\n"),
          datePublished: new Date(tag.tag_last_pushed),
          dateModified: new Date(tag.last_updated),
          _digest: tag.digest,
          _tagStatus: tag.tag_status,
          _mediaType: tag.media_type,
          _fullSize: tag.full_size,
          _images: archImages.map((img) => ({
            digest: img.digest,
            os: img.os,
            architecture: img.architecture,
            size: img.size,
            status: img.status,
            lastPulled: img.last_pulled,
            lastPushed: img.last_pushed,
          })),
        };
      });

    return {
      feed: {
        title: `${imageFullName} tags${arch ? ` (${arch})` : ""}`,
        description: metadata.description,
        homePageUrl,
        _isOfficial: isOfficial,
      },
      items,
    };
  },
});

const MetadataSchema = z.object({
  description: z.string(),
});
const TagsSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      tag_status: z.string(),
      digest: z.string(),
      media_type: z.string(),
      last_updated: z.iso.datetime(),
      tag_last_pushed: z.iso.datetime(),
      full_size: z.number(),
      images: z.array(
        z.object({
          digest: z.string(),
          os: z.string(),
          architecture: z.string(),
          size: z.number(),
          status: z.string(),
          last_pulled: z.iso.datetime(),
          last_pushed: z.iso.datetime(),
        }),
      ),
    }),
  ),
});
