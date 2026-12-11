import fs from "node:fs/promises";
import type { Tool } from "./registry.ts";
import { resolveWithin } from "../security/workspace.ts";

export function createReadFileTool(root: string): Tool {
  return {
    name: "read_file",
    description: "读取工作区内的文本文件内容",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "相对于工作区根目录的文件路径" },
      },
      required: ["path"],
    },
    execute: async (args) => {
      // 模型给的路径不可信，先过安全关卡
      const safePath = resolveWithin(root, String(args.path));
      const content = await fs.readFile(safePath, "utf-8");
      return content;
    },
  };
}
