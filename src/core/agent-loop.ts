import { ToolRegistry } from "../tools/registry.ts";
import type { AgentLoopInput, ContentBlock, Message } from "./types.ts";

export const fakeSend = async (
  messages: Message[],
  model: string,
): Promise<string> => {
  const last = messages[messages.length - 1];
  const text = last?.content
    .filter((b) => b.type === "text")
    .map((b) => (b as Extract<ContentBlock, { type: "text" }>).text)
    .join("");
  return `[${model}] 收到：${text ?? ""}`;
};

// M1 最小循环：一个请求-响应，先把数据流跑通
// export async function agentLoop(input: AgentLoopInput): Promise<Message[]> {
//   const { prompt, context, config, send } = input;

//   // ① 本轮新消息进历史
//   context.messages.push(...prompt.messages);

//   // ② 发请求
//   const reply = await send(context.messages, config.model);

//   // ③ 模型回复进历史
//   context.messages.push({
//     role: "assistant",
//     content: reply,
//   });

//   return context.messages;
// }

//M2
// const MAX_STEPS = 10; // 防无限调用
// M4之后就做到可选择配置了孩子

export async function agentLoop(
  input: AgentLoopInput,
  registry: ToolRegistry,
): Promise<Message[]> {
  const { prompt, context, config, send, signal } = input;
  context.messages.push(...prompt.messages);

  const maxSteps = config.maxSteps ?? 10;
  for (let step = 0; step < maxSteps; step++) {
    if (signal?.aborted) break; // 用户取消了

    const reply = await send(context.messages, config.model, signal);
    context.messages.push({ role: "assistant", content: reply });

    // 找工具调用块
    const calls = reply.filter((b) => b.type === "tool_call") as Extract<
      ContentBlock,
      { type: "tool_call" }
    >[]; //在这里，reply是一个ContentBlock数组，我们使用filter方法来筛选出所有类型为"tool_call"的块。然后，我们使用TypeScript的类型断言（as）将这些块转换为特定的类型Extract<ContentBlock, { type: "tool_call" }>，以便在后续代码中可以安全地访问它们的属性。
    if (calls.length === 0) break; // 没有工具调用 = 最终答案，停

    // 执行每个工具，结果塞回历史
    for (const call of calls) {
      const tool = registry.get(call.name);
      let resultText: string;
      if (!tool) {
        resultText = `错误：工具 ${call.name} 不存在`;
      } else {
        try {
          const args = tool.schema ? tool.schema.parse(call.args) : call.args;
          resultText = String(await tool.execute(args));
        } catch (e) {
          // 错误变成结果交还模型，不中断循环（错误是值，不是异常）
          resultText = `工具执行失败：${e instanceof Error ? e.message : String(e)}`;
        }
      }
      context.messages.push({
        role: "tool",
        content: [
          { type: "tool_result", toolCallId: call.id, content: resultText },
        ],
      });
    }
    // 回到循环顶部，模型看到工具结果，给下一步
  }
  return context.messages;
}
