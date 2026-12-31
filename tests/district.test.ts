import { it, expect } from "vitest";
import { arrange, move, unlocked } from "../src/district";
it("解放の境界", () => {
  [3, 6, 12, 20, 30].forEach((n, i) => {
    expect(unlocked(n - 1)).toBe(i);
    expect(unlocked(n)).toBe(i + 1);
  });
});
it("既存12星の配置、交換と移動を維持し、次の施設は空き地に一度だけ追加", () => {
  const initial = arrange(12, null);
  expect(initial).toEqual([0, 1, 2, null, null]);
  const moved = move(move(initial, 0, 1), 1, 4);
  expect(arrange(12, moved)).toEqual([1, null, 2, null, 0]);
  expect(arrange(20, moved)).toEqual([1, 3, 2, null, 0]);
  expect(arrange(30, moved)).toEqual([1, 3, 2, 4, 0]);
});
it("重複や未解放の施設を除く", () => {
  expect(arrange(6, [1, 1, 4, "0", -1])).toEqual([1, 0, null, null, null]);
});
