import { defineRoute } from "@anyfeed/platform";

export default defineRoute({
  name: "New tag for image on Docker Hub",
  params: {
    image: {
      name: "Image name",
      type: "string", // 可选：string, number, boolean
      required: true, // 默认 false
      // 可选：description, placeholder
    },
    arch: {
      name: "Architecture",
      type: "string",
      description: "The architecture of the image; default: linux/amd64",
      placeholder: "linux/amd64",
    },
  },
  url: "https://hub.docker.com/",
  suggestRoutePath: "/docker/:image",
  actions: async (ctx) => {
    console.log("image", ctx.params.image);
    console.log("arch", ctx.params.arch);

    // TODO
    return {
      feed: {
        title: "Docker Image Tag",
      },
      items: [],
    };
  },
});
