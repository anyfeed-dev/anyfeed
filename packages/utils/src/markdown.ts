export function stripMarkdownLinks(input: string): string {
  // Keep fenced code blocks unchanged; only strip links in non-code parts.
  const parts = input.split(/(```[\s\S]*?```)/g);

  return parts
    .map((part) => {
      if (part.startsWith("```")) return part;

      let s = part;

      // Images: ![alt](url) -> alt
      s = s.replace(/!\[([^\]]*)\]\((?:[^)]+)\)/g, "$1");

      // Inline links: [text](url) -> text
      s = s.replace(/\[([^\]]+)]\((?:[^)]+)\)/g, "$1");

      // Reference-style links: [text][id] -> text
      s = s.replace(/\[([^\]]+)]\[[^\]]*]/g, "$1");

      // Strip reference definitions: [id]: https://...
      s = s.replace(/^\s*\[[^\]]+]:\s*\S+.*$/gm, "");

      // Autolinks: <https://...> -> https://...
      s = s.replace(/<((?:https?:\/\/|mailto:)[^>]+)>/g, "$1");

      return s;
    })
    .join("")
    .trimEnd();
}
