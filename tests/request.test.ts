import { it, expect } from "vitest";
import {
  startJob,
  evaluateJob,
  connect,
  disconnect,
  changeEquipment,
  peer,
} from "../src/request";
it("機器だけでは配線されない", () => {
  const w = startJob();
  changeEquipment(w, 1);
  expect(evaluateJob(w)).toMatchObject({ success: false, cables: 0, cost: 3 });
  expect(evaluateJob(w).results.map((r) => r.ok)).toEqual([false, false, true]);
});
it("二重接続をどちらの端でも防ぎ、抜線後に再利用", () => {
  const w = startJob();
  connect(w, "device0", "router");
  expect(connect(w, "router", "device1")).toBeTruthy();
  expect(connect(w, "device1", "device0")).toBeTruthy();
  expect(w.cables).toHaveLength(1);
  disconnect(w, "router");
  expect(peer(w, "device0")).toBeUndefined();
  expect(connect(w, "device1", "router")).toBe("");
});
it("端末同士の直結だけでは家庭内LANに届かない", () => {
  const w = startJob();
  connect(w, "device1", "device0");
  expect(evaluateJob(w).results.map((r) => r.ok)).toEqual([false, false, true]);
});
it("上流ケーブルも手動で接続し、機器を替えても同番号の配線を維持", () => {
  const w = startJob();
  changeEquipment(w, 2);
  connect(w, "device1", "sw4");
  connect(w, "sw2", "device0");
  expect(evaluateJob(w).success).toBe(false);
  connect(w, "router", "sw1");
  expect(evaluateJob(w)).toMatchObject({ cost: 9, success: false });
  expect(changeEquipment(w, 1)).toBe(true);
  expect(evaluateJob(w)).toMatchObject({ cables: 3, cost: 6, success: true });
  disconnect(w, "sw1");
  expect(evaluateJob(w).success).toBe(false);
  expect(startJob().cables).toEqual([]);
});
it("存在しない端子、自己接続、使用中の端子を失う交換を拒否", () => {
  const w = startJob();
  changeEquipment(w, 2);
  expect(connect(w, "sw9", "router")).toBeTruthy();
  expect(connect(w, "sw1", "sw2")).toBeTruthy();
  expect(connect(w, "device0", "device0")).toBeTruthy();
  connect(w, "sw8", "router");
  expect(changeEquipment(w, 1)).toBe(false);
  expect(peer(w, "router")).toBe("sw8");
});
