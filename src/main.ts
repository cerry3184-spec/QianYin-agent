import { agentLoop } from "./core/agent-loop.ts";
import { createOpenAISend } from "./providers/openai.ts";
import { ToolRegistry } from "./tools/registry.ts";
import type { AgentLoopInput } from "./core/types.ts";
import { createReadFileTool } from "./tools/read-file.ts";
import { createWriteFileTool } from "./tools/write-file.ts";
import { createListDirTool } from "./tools/list-dir.ts";
import { createTerminalTool } from "./tools/terminal.ts";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { saveSession, loadSession } from "./sessions/session.ts";
import { z } from "zod";

// 命令行确认函数：打印命令，等用户输入 y/n
async function confirm(command: string): Promise<boolean> {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  const answer = await rl.question(
    `\n⚠️  即将执行命令：${command}\n请输入 y 确认，其它键拒绝：\n`,
  );
  rl.close();
  return answer.trim().toLowerCase() === "y";
}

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
  schema: z.object({ a: z.number(), b: z.number() }),
  execute: (args) => {
    const a = Number(args.a);
    const b = Number(args.b);
    return String(a + b);
  },
});

const ROOT = "C:/Users/weitian/Desktop/pi学习/picoagent";
registry.register(createReadFileTool(ROOT));
registry.register(createWriteFileTool(ROOT));
registry.register(createListDirTool(ROOT));
registry.register(createTerminalTool(ROOT, confirm));

// 2. 工厂造 send，绑定 registry（闭包）

const send = createOpenAISend(registry);

const SESSION_FILE = "session.json";
const input: AgentLoopInput = {
  prompt: {
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "帮我执行一下 node -v，看看当前的 Node 版本",
          },
        ],
      },
    ],
  },
  context: { messages: loadSession(SESSION_FILE) },
  config: { model: process.env.OPENAI_MODEL! },
  signal: undefined,
  send,
};

agentLoop(input, registry).then((messages) => {
  console.log(JSON.stringify(messages, null, 2));
  saveSession(SESSION_FILE, messages);
});
