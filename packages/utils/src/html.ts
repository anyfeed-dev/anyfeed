export type EscapeHtmlOptions = {
  /**
   * How to handle newlines in the input text.
   * Default: keep
   * - keep: keep `\n` as-is (default)
   * - br: convert `\n` to `<br/>`
   */
  newline?: "keep" | "br";
};

export function escapeHtml(text: string, opts: EscapeHtmlOptions = {}): string {
  let s = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

  if (opts.newline === "br") {
    s = s.replace(/\n/g, "<br/>");
  }

  return s;
}
