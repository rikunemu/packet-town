import { it, expect } from "vitest";
import { evaluateJob, startJob } from "../src/request";
it("未配線では端末2台が未達", () => {
  expect(evaluateJob(startJob()).results.map((r) => r.ok)).toEqual([
    false,
    false,
    true,
  ]);
});
it("直結できるのは1台まで", () => {
  const state = evaluateJob({ equipment: 0, connected: [true, true] });
  expect(state.results.map((r) => r.ok)).toEqual([true, false, true]);
  expect(state.success).toBe(false);
});
it("スイッチの上流用ケーブルも予算に含める", () => {
  expect(evaluateJob({ equipment: 1, connected: [true, true] })).toMatchObject({
    capacity: 4,
    cost: 6,
    cables: 3,
    success: true,
  });
  expect(evaluateJob({ equipment: 2, connected: [true, true] })).toMatchObject({
    cost: 9,
    success: false,
  });
});
it("再挑戦時に配線を引き継がない", () => {
  const first = startJob();
  first.connected[0] = true;
  expect(startJob().connected).toEqual([false, false]);
});
