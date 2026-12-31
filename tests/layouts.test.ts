import { expect, it } from "vitest";
import { readLayout, recordBest } from "../src/layouts";
const solution = (middle: number) =>
  Array.from({ length: 20 }, (_, i) =>
    i === 7 ? middle : i === 6 || i === 8 ? 1 : 0,
  );
it("5Gから3Gに改善し、後の高額な解や未完成の編集でもベストを保持", () => {
  const layout = readLayout(0, null);
  const b = solution(2);
  expect(recordBest(0, layout, b)).toBe(true);
  b[7] = 1;
  expect(recordBest(0, layout, b)).toBe(true);
  b[7] = 0;
  expect(recordBest(0, layout, b)).toBe(false);
  expect(recordBest(0, layout, solution(2))).toBe(false);
  layout.draft = b;
  expect(readLayout(0, JSON.stringify(layout))).toEqual({
    draft: b,
    best: solution(1),
  });
});
it("不正なJSONや配線を除き、正常な側だけ復元", () => {
  expect(readLayout(0, "{")).toEqual({});
  for (const draft of [
    [0],
    solution(-1),
    solution(4),
    solution(1.5),
    Array(20).fill(1),
  ]) {
    expect(
      readLayout(0, JSON.stringify({ draft, best: solution(1) })).draft,
    ).toBeUndefined();
  }
  expect(
    readLayout(0, JSON.stringify({ draft: solution(0), best: solution(0) })),
  ).toEqual({ draft: solution(0), best: undefined });
});
