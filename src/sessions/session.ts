import fs from "node:fs";
import path from "node:path";
import type { Message } from "../core/types.ts";

export function saveSession(filePath: string, messages: Message[]): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(messages, null, 2), "utf-8");
}

// 加载会话：文件不存在时返回空数组（第一次运行是正常情况）
export function loadSession(filePath: string): Message[] {
  if (!fs.existsSync(filePath)) return [];
  const text = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(text) as Message[];
}
