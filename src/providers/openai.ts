import type { SendFn, ContentBlock } from "../core/types.ts";
import type { ToolRegistry } from "../tools/registry.ts";

// 内部块 → DeepSeek/OpenAI 协议要求的消息格式
function toProtocolMessage(m: { role: string; content: ContentBlock[] }) {
  if (m.role === "tool") {
    // tool_result 块要单独拆成 role:tool 的消息，带 tool_call_id
    return m.content
      .filter((b) => b.type === "tool_result")
      .map((b) => ({
        role: "tool",
        tool_call_id: (b as Extract<ContentBlock, { type: "tool_result" }>)
          .toolCallId,
        content: (b as Extract<ContentBlock, { type: "tool_result" }>).content,
      }));
  }

  // assistant / user / system：把 text 块拼成字符串
  // assistant / user / system：拼 text，同时还原 tool_calls
  const text = m.content
    .filter((b) => b.type === "text")
    .map((b) => (b as Extract<ContentBlock, { type: "text" }>).text)
    .join("");

  const toolCalls = m.content
    .filter((b) => b.type === "tool_call")
    .map((b) => {
      const c = b as Extract<ContentBlock, { type: "tool_call" }>;
      return {
        id: c.id,
        type: "function",
        function: { name: c.name, arguments: JSON.stringify(c.args) },
      };
    });

  const msg: Record<string, unknown> = { role: m.role, content: text };
  if (toolCalls.length > 0) msg.tool_calls = toolCalls;
  return [msg];
}

// 工厂函数 + 闭包：外层接住 registry，内层返回的 SendFn 记住它
export function createOpenAISend(registry: ToolRegistry): SendFn {
  return async (messages, model, signal) => {
    const base = process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("缺少 OPENAI_API_KEY");

    // 每条内部消息可能拆成多条协议消息（tool_result 会展开）
    const protocolMessages = messages.flatMap(toProtocolMessage);

    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: protocolMessages,
        tools: registry.toToolDeclarations(),
      }),
      signal, // (注意，这里的 signal 是可选的，如果没有传入，就不传给 fetch，且fetch(url, { signal }) 是原生 API)
    });

    if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const choice = data.choices[0].message;

    // 这一版先只解析文字；工具调用下一小步加
    // 解析工具调用：OpenAI 返回的工具调用是一个数组，里面每个元素是一个工具调用对象M2的改动
    const blocks: ContentBlock[] = [];
    if (choice.content) blocks.push({ type: "text", text: choice.content });
    if (choice.tool_calls) {
      for (const tc of choice.tool_calls) {
        blocks.push({
          type: "tool_call",
          id: tc.id,
          name: tc.function.name,
          args: JSON.parse(tc.function.arguments || "{}"),
        });
      }
    }
    return blocks;
  };
}
