import { exec } from "node:child_process";
import { promisify } from "node:util";
import type { Tool } from "./registry.ts";

const execAsync = promisify(exec);

const BLOCKED = ["rm -rf", "del /f", "format ", "mkfs", ":(){ :|:& };:"];

// 工厂：注入工作区根目录 + 确认函数
export function createTerminalTool(
  root: string,
  confirm: (command: string) => Promise<boolean>,
): Tool {
  return {
    name: "terminal",
    description:
      "在工作区目录下执行一条 shell 命令，危险命令会被拒绝，执行前需要用户确认",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "要执行的 shell 命令" },
      },
      required: ["command"],
    },
    execute: async (args) => {
      const command = String(args.command);

      // 第一道：黑名单
      if (
        BLOCKED.some((b) => command.toLowerCase().includes(b.toLowerCase()))
      ) {
        return `拒绝执行：命令命中危险黑名单`;
      }

      // 第二道：用户确认
      const ok = await confirm(command);
      if (!ok) return `用户拒绝了命令：${command}`;

      // 第三道：cwd 锁定在工作区
      try {
        const { stdout, stderr } = await execAsync(command, { cwd: root });
        return (stdout + stderr).trim() || "(命令无输出)";
      } catch (e) {
        // 错误是值，不是异常（复用 agent-loop 的机制，但这里自己兜住更清晰）
        return `命令执行失败：${e instanceof Error ? e.message : String(e)}`;
      }
    },
  };
}
