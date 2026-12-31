import { it, expect } from "vitest";
import { levels, check, daily, fixed } from "../src/model";
it("配線と予算", () => {
  const board = Array(20).fill(0);
  expect(check(levels[0], board).stars).toBe(0);
  board[6] = board[7] = board[8] = 1;
  expect(check(levels[0], board).stars).toBe(3);
  board[7] = 2;
  expect(check(levels[0], board).stars).toBe(2);
  board[7] = 3;
  expect(check(levels[0], board).stars).toBe(0);
  expect(check(levels[4], board).stars).toBe(3);
});
it("分岐", () => {
  const board = Array(20).fill(0);
  board[6] = board[7] = board[8] = 1;
  expect(check(levels[2], board).stars).toBe(0);
  board[7] = 2;
  expect(check(levels[2], board).stars).toBe(3);
});
it("日替わり", () => {
  const l = daily("2026-01-12");
  expect(l).toEqual(daily("2026-01-12"));
  expect(fixed(l, l.start)).toBe(true);
});
[
  "00000011100000000000",
  "01110010100000000000",
  "00000012100000000000",
  "00000021100200000000",
  "00000011300000000000",
  "00000021300000000000",
  "00000211130000000000",
  "02130010100202001010",
  "00000100202132000000",
  "02000010120213000010",
].forEach((solution, i) =>
  it(levels[i].title, () => {
    const board = solution.split("").map(Number);
    expect(board.every((n, j) => !n || !fixed(levels[i], j))).toBe(true);
    expect(check(levels[i], board).stars).toBe(3);
  }),
);
it("未接続の家に探索経路を誤表示しない", () => {
  const b = Array(20).fill(0);
  b[6] = 1;
  expect(check(levels[0], b)).toMatchObject({
    routes: [],
    failure: { target: 9, fault: null, path: [] },
  });
});
it("分岐の修正後は警告を残さない", () => {
  const b = Array(20).fill(0);
  b[6] = b[7] = b[8] = 1;
  expect(check(levels[2], b).failure).toEqual({
    target: null,
    fault: 7,
    path: [5, 6, 7],
  });
  b[7] = 2;
  expect(check(levels[2], b).failure).toBeNull();
});
it("同一LANと別LANの失敗経路を成功経路から分ける", () => {
  const b = Array(20).fill(0);
  b[6] = 2;
  b[7] = b[8] = 1;
  expect(check(levels[5], b)).toMatchObject({
    routes: [[5, 6, 1]],
    failure: { target: 9, fault: null, path: [5, 6, 7, 8, 9] },
  });
  b[6] = 3;
  expect(check(levels[5], b).failure).toEqual({
    target: 1,
    fault: 6,
    path: [5, 6, 1],
  });
});
