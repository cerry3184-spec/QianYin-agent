import fs from "node:fs/promises";
import type { Tool } from "./registry.ts";
import { resolveWithin } from "../security/workspace.ts";

// 工厂函数：注入工作区根目录，返回绑定了 root 的目录列举工具
export function createListDirTool(root: string): Tool {
  return {
    name: "list_dir",
    description: "列出工作区内某个目录下的文件和子目录",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "相对于工作区根目录的目录路径，用 . 表示根目录",
        },
      },
      required: ["path"],
    },
    execute: async (args) => {
      // 模型给的路径不可信，先过安全关卡
      const safePath = resolveWithin(root, String(args.path));
      const entries = await fs.readdir(safePath);
      return entries.join("\n");
    },
  };
}
