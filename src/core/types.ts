export type Role = "system" | "user" | "assistant" | "tool";

// 模型/工具的内容块：要么是文字，要么是一次工具调用
export type ContentBlock =
  | { type: "text"; text: string }
  | {
      type: "tool_call";
      id: string;
      name: string;
      args: Record<string, unknown>;
    }
  | { type: "tool_result"; toolCallId: string; content: string };

export interface Message {
  role: Role;
  content: ContentBlock[];
}

// 这是 AgentLoop 的第一个参数：本轮新消息
export interface Prompt {
  messages: Message[];
}

// 这是第二个参数：上下文

export interface Context {
  messages: Message[]; // 完整历史
}

// 这是第三个参数：配置
export interface Config {
  model: string; // 第一版先直接用模型名字符串
  maxSteps?: number; // 最大循环次数，默认 10
}

// 第四个参数：取消开关（第一版先占位，M4 才真正实现取消）
export type CancelSignal = AbortSignal | undefined;

// 第五个参数：发请求的函数。给它消息和模型名，返回模型的回复文本以及工具调用
export type SendFn = (
  messages: Message[],
  model: string,
  signal?: AbortSignal,
) => Promise<ContentBlock[]>;

export interface AgentLoopInput {
  prompt: Prompt;
  context: Context;
  config: Config;
  signal: CancelSignal;
  send: SendFn;
}
