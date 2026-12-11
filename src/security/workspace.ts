import path from "node:path";

// 把所有路径约束在工作区根目录内
export function resolveWithin(root: string, userPath: string): string {
  const absRoot = path.resolve(root);
  const target = path.resolve(absRoot, userPath);
  if (target !== absRoot && !target.startsWith(absRoot + path.sep)) {
    throw new Error(`路径越界：${userPath}`);
  }
  return target;
}
