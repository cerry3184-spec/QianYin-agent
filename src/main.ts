import { agentLoop } from "./core/agent-loop.ts";
import { createOpenAISend } from "./providers/openai.ts";
import { ToolRegistry } from "./tools/registry.ts";
import type { AgentLoopInput } from "./core/types.ts";
import { createReadFileTool } from "./tools/read-file.ts";
import { createWriteFileTool } from "./tools/write-file.ts";

// 1. 建注册表，注册一个加法工具
const registry = new ToolRegistry();
registry.register({
  name: "add",
  description: "计算两个数字相加的结果",
  parameters: {
    type: "object",
    properties: {
      a: { type: "number", description: "第一个数" },
      b: { type: "number", description: "第二个数" },
    },
    required: ["a", "b"],
  },
  execute: (args) => {
    const a = Number(args.a);
    const b = Number(args.b);
    return String(a + b);
  },
});

const ROOT = "C:/Users/weitian/Desktop/pi学习/picoagent";
registry.register(createReadFileTool(ROOT));
registry.register(createWriteFileTool(ROOT));

// 2. 工厂造 send，绑定 registry（闭包）
const send = createOpenAISend(registry);

const input: AgentLoopInput = {
  prompt: {
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "请在 sandbox-demo 目录下创建一个 hello.ts 文件，内容是一个打印 'hello from agent' 的 TypeScript 语句",
          },
        ],
      },
    ],
  },
  context: { messages: [] },
  config: { model: process.env.OPENAI_MODEL! },
  signal: undefined,
  send,
};

agentLoop(input, registry).then((messages) =>
  console.log(JSON.stringify(messages, null, 2)),
);
