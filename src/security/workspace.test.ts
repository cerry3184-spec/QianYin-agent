import { describe, it, expect } from "vitest";
import path from "node:path";
import { resolveWithin } from "../src/security/workspace.ts";

const root = path.resolve("C:/tmp/workspace");

describe("resolveWithin 路径边界", () => {
  it("允许根目录内的合法路径", () => {
    expect(resolveWithin(root, "src/main.ts")).toBe(
      path.join(root, "src/main.ts"),
    );
  });

  it("允许根目录本身", () => {
    expect(resolveWithin(root, ".")).toBe(root);
  });

  it("挡住 .. 越界", () => {
    expect(() => resolveWithin(root, "../../secret.txt")).toThrow("路径越界");
  });

  it("挡住绝对路径逃逸", () => {
    expect(() => resolveWithin(root, "C:/Windows/system32")).toThrow(
      "路径越界",
    );
  });

  it("挡住前缀相似的目录（C:\\abc 不等于 C:\\abcd）", () => {
    expect(() => resolveWithin("C:/tmp/abc", "../abcd/evil.txt")).toThrow(
      "路径越界",
    );
  });
});
