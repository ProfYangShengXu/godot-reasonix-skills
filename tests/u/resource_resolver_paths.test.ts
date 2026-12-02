import { describe, expect, it } from "vitest";
import { ResolvePath } from "../../tools/resource_resolver.js";

/**
 * ResolvePath 把宿主机路径映射回 res:// 路径。
 * 回归：此前用裸 startsWith(project_root) 判断归属，前缀相同的兄弟目录
 * （如 /tmp/game 与 /tmp/game_copy）会被误判为项目内，静默返回错误的 res:// 路径。
 */
describe("ResolvePath fs_to_godot ownership", () => {
  it("前缀相同的兄弟目录必须被判为项目外", async () => {
    const root = process.platform === "win32" ? "C:/tmp/game" : "/tmp/game";
    const sibling = process.platform === "win32" ? "C:/tmp/game_copy" : "/tmp/game_copy";

    const ok = await ResolvePath({
      path: `${root.replace(/\/$/, "")}/assets/hero.png`,
      direction: "fs_to_godot",
      project_root: root,
    });
    expect(ok.resolved).toBe("res://assets/hero.png");

    const crossed = await ResolvePath({
      path: `${sibling}/assets/hero.png`,
      direction: "fs_to_godot",
      project_root: root,
    });
    expect(crossed.resolved).toBe("");
    expect(crossed.error).toContain("不在项目目录内");
  });

  it("项目根自身不产生 res:/// 这类畸形路径", async () => {
    const root = process.platform === "win32" ? "C:/tmp/game" : "/tmp/game";
    const self = await ResolvePath({
      path: root,
      direction: "fs_to_godot",
      project_root: root,
    });
    expect(self.resolved).toBe("");
    expect(self.error).toBeDefined();
  });
});
