import type { ZodType } from "zod";

export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  //参数是一个键值对对象，键是字符串，值是什么我暂时不知道，用的时候你自己判断。”
  execute: (args: Record<string, unknown>) => Promise<string> | string;
  schema?: ZodType<Record<string, unknown>>; // 校验器：parse 后得到一个参数对象
}

export class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(
    tool: Tool, //tool是参数，Tool是tool的参数类型//
  ): void {
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  list(): Tool[] {
    return [...this.tools.values()];
  }

  toToolDeclarations() {
    return this.list().map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
  }
}
