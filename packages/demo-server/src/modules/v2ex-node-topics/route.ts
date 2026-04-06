import { defineRoute } from "@anyfeed/platform";
import { escapeHtml, ofetch, z } from "@anyfeed/utils";

export default defineRoute({
  name: "V2EX Node Topics",
  params: {
    node: {
      name: "Node",
      type: "string",
      required: true,
      description: "V2EX node name, such as 'python' or 'vpn'",
    },
  },
  secrets: {
    token: {
      name: "V2EX API Token",
      description: "Optional Bearer token for the V2EX API",
    },
  },
  url: "https://www.v2ex.com/",
  suggestRoutePath: "/v2ex/node/:node",
  actions: async (ctx) => {
    const { node } = ctx.params;
    const { token } = ctx.secrets;

    const headers: Record<string, string> = {
      Accept: "application/json",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = TopicsResponseSchema.parse(
      await ofetch(`https://www.v2ex.com/api/v2/nodes/${encodeURIComponent(node)}/topics?p=1`, {
        headers,
      }),
    );

    const items = response.result.map((topic) => {
      const contentParts: string[] = [];
      const textParts: string[] = [];

      contentParts.push(`<p><strong>Replies:</strong> ${topic.replies.toLocaleString()}</p>`);
      textParts.push(`Replies: ${topic.replies.toLocaleString()}`);

      if (topic.last_reply_by) {
        contentParts.push(`<p><strong>Last Reply By:</strong> ${escapeHtml(topic.last_reply_by)}</p>`);
        textParts.push(`Last Reply By: ${topic.last_reply_by}`);
      }

      const publishedAt = fromUnixTimestamp(topic.created);
      contentParts.push(`<p><strong>Published:</strong> ${publishedAt.toLocaleString()}</p>`);
      textParts.push(`Published: ${publishedAt.toLocaleString()}`);

      if (topic.content_rendered) {
        contentParts.push(`<hr/><div>${topic.content_rendered}</div>`);
      } else if (topic.content) {
        contentParts.push(`<hr/><div>${escapeHtml(topic.content, { newline: "br" })}</div>`);
      }

      if (topic.content) {
        textParts.push("");
        textParts.push(topic.content);
      }

      return {
        id: topic.id.toString(),
        title: topic.title,
        url: topic.url,
        contentHtml: contentParts.join(""),
        contentText: textParts.join("\n"),
        datePublished: publishedAt,
        dateModified: fromOptionalUnixTimestamp(topic.last_modified),
        _node: node,
        _replies: topic.replies,
        _lastReplyBy: topic.last_reply_by || undefined,
        _lastTouched: topic.last_touched,
        _syntax: topic.syntax,
      };
    });

    return {
      feed: {
        title: `V2EX /${node} topics`,
        description: response.message,
        homePageUrl: `https://www.v2ex.com/go/${encodeURIComponent(node)}`,
        _node: node,
        _success: response.success,
      },
      items,
    };
  },
});

function fromUnixTimestamp(value: number): Date {
  return new Date(value * 1000);
}

function fromOptionalUnixTimestamp(value: number): Date | undefined {
  if (value <= 0) {
    return undefined;
  }

  return fromUnixTimestamp(value);
}

const TopicSchema = z.object({
  id: z.number(),
  title: z.string(),
  content: z.string().nullable().optional(),
  content_rendered: z.string().nullable().optional(),
  syntax: z.number().optional(),
  url: z.string(),
  replies: z.number(),
  last_reply_by: z.string(),
  created: z.number(),
  last_modified: z.number(),
  last_touched: z.number(),
});

const TopicsResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  result: z.array(TopicSchema),
});
