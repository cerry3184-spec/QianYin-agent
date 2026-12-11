import fs from "node:fs/promises";
import path from "node:path";
import type { Tool } from "./registry.ts";
import { resolveWithin } from "../security/workspace.ts";

// 工厂函数：注入工作区根目录，返回绑定了 root 的文件写入工具
export function createWriteFileTool(root: string): Tool {
  return {
    name: "write_file",
    description: "在工作区内写入或创建文本文件，会自动创建不存在的父目录",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "相对于工作区根目录的文件路径" },
        content: { type: "string", description: "要写入的完整文件内容" },
      },
      required: ["path", "content"],
    },
    execute: async (args) => {
      // 模型给的路径不可信，先过安全关卡（和 read_file 一样）
      const safePath = resolveWithin(root, String(args.path));
      // 父目录可能不存在，先建好，否则写入失败
      await fs.mkdir(path.dirname(safePath), { recursive: true });
      await fs.writeFile(safePath, String(args.content), "utf-8");
      return `已写入：${args.path}`;
    },
  };
}
