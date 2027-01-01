import { it, expect } from "vitest";
import { decode, encode, type Progress } from "../src/transfer";
import { levels } from "../src/model";

function sample(): Progress {
  const board = Array.from("00000011100000000000", Number);
  return {
    scores: { "0": 3, "ipv4-2": 2, "daily-v2-2026-12-31": 3 },
    stage: 0,
    layouts: levels.map((_, i) => (i ? {} : { draft: board, best: board })),
    plots: [null, null, 0, null, null],
  };
}
it("星、作業中の配線、ベスト、施設とステージを往復", () => {
  expect(decode(encode(sample()))).toEqual(sample());
});
it("切断、異なる版、転記ミス、サイズ超過を拒否", () => {
  const code = encode(sample());
  for (const bad of [
    code.slice(0, -1),
    code.replace("PT1", "PT2"),
    code.slice(0, 5) + "!" + code.slice(6),
    "a".repeat(131073),
  ]) {
    expect(() => decode(bad)).toThrow();
  }
});
it("範囲外・重複・不正日付・未成功のベストを拒否", () => {
  for (const diff of [
    { stage: 10 },
    { scores: { 0: 4 } },
    { scores: { "daily-v2-2026-02-31": 2 } },
    { plots: [0, 0, null, null, null] },
    { plots: [1, null, null, null, null] },
    { layouts: [] },
    { extra: true },
  ]) {
    expect(() => encode({ ...sample(), ...diff } as Progress)).toThrow();
  }
  const s = sample();
  s.layouts[0].best = Array(20).fill(0);
  expect(() => encode(s)).toThrow();
  s.layouts[0] = { draft: Array(20).fill(3) };
  expect(() => encode(s)).toThrow();
});
