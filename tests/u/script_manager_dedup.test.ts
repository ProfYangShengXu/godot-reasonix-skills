import { describe, expect, it } from "vitest";
import { ConnectSignal } from "../../tools/script_manager.js";
import { mkdtemp, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * ConnectSignal 需要能识别已存在的连接。
 * 回归：此前用 `method` 字段比较，但序列化器写的是 Godot 的 `method="..."`，
 * 解析回来的键名不同 → 重复连接永远检测不到。
 */
describe("ConnectSignal duplicate detection", () => {
  const scene = `[gd_scene load_steps=1 format=3]

[node name="Root" type="Node2D"]
`;

  it("第二次相同连接应被拒绝", async () => {
    const dir = await mkdtemp(join(tmpdir(), "sm-"));
    const scenePath = join(dir, "main.tscn");
    await writeFile(scenePath, scene, "utf-8");

    const input = {
      scene_path: scenePath,
      signal_node_path: "Root",
      signal_name: "ready",
      target_node_path: "Root",
      method_name: "on_ready",
    };

    const first = await ConnectSignal(input);
    expect(first.error).toBeUndefined();

    const second = await ConnectSignal(input);
    expect(second.error).toContain("已存在");

    const text = await readFile(scenePath, "utf-8");
    expect(text.split("on_ready").length - 1).toBe(1);
  });
});
