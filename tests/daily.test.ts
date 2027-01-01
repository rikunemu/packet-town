import { it, expect } from "vitest";
import { generateDaily, localDay } from "../src/daily";
import { check, fixed, type Level } from "../src/model";

// 障害物の違いだけでは別問題と数えない。
function signature(l: Level) {
  return [0, 1, 2, 3]
    .map((flip) => {
      const transform = (i: number) =>
        (flip & 1 ? 4 - (i % 5) : i % 5) +
        5 * (flip & 2 ? 3 - Math.floor(i / 5) : Math.floor(i / 5));
      return JSON.stringify([
        transform(l.start),
        l.homes.map(transform).sort(),
        l.remote.map(transform).sort(),
      ]);
    })
    .sort()[0];
}
it("30日間の再現性、反転を除く種類、全問の星3解", () => {
  const unique = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const day = localDay(new Date(2026, 11, 16 + i));
    const puzzle = generateDaily(day);
    const { level, board } = puzzle;
    expect(generateDaily(day)).toEqual(puzzle);
    expect(level.homes.length).toBeGreaterThan(0);
    expect(level.remote.length).toBeGreaterThan(0);
    expect(board.every((t, i) => !t || !fixed(level, i))).toBe(true);
    expect(check(level, board).stars).toBe(3);
    unique.add(signature(level));
  }
  expect(unique.size).toBeGreaterThanOrEqual(15);
});
it("試行上限で固定面を使用する", () => {
  const { level, board } = generateDaily("2026-12-31", 0);
  expect(check(level, board).stars).toBe(3);
  expect(generateDaily("2027-01-01", 0).level).toEqual(level);
});
it("現地の日付を使う", () => {
  expect(localDay(new Date(2027, 0, 1, 0, 1))).toBe("2027-01-01");
});
