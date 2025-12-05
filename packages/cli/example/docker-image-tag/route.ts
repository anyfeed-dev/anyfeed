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
  },
  url: "https://hub.docker.com/",
  actions: async (_ctx) => {
    return {
      feed: {
        title: "Docker Image Tag",
      },
      items: [],
    };
  },
});
