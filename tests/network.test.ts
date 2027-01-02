import { expect, it } from "vitest";
import { defaults, probe, validate } from "../src/network";
import {
  startJob,
  changeEquipment,
  connect,
  evaluateJob,
} from "../src/request";
it("同じ/24では直接、別回線では次ホップが必要", () => {
  const w = startJob();
  changeEquipment(w, 1);
  connect(w, "device0", "sw1");
  connect(w, "device1", "sw2");
  w.configs[0].gateway = "";
  expect(probe(w.cables, w.configs, 0, 1)).toMatchObject({
    ok: true,
    text: expect.stringContaining("直接送信"),
  });
  expect(probe(w.cables, w.configs, 0, "remote").text).toContain("未設定");
  w.configs[0].gateway = "192.168.1.1";
  expect(probe(w.cables, w.configs, 0, "remote").ok).toBe(false);
  connect(w, "router", "sw3");
  expect(probe(w.cables, w.configs, 0, "remote")).toMatchObject({
    ok: true,
    text: expect.stringContaining("次ホップ → 192.168.1.1"),
  });
  expect(evaluateJob(w).success).toBe(true);
  w.configs[0].prefix = 16;
  expect(probe(w.cables, w.configs, 0, "remote").ok).toBe(false);
  expect(evaluateJob(w).success).toBe(false);
});
it("異なるスイッチで分断された同一/24は届かない", () => {
  expect(
    probe(
      [
        ["device0", "sw1"],
        ["device1", "swB1"],
      ],
      defaults(),
      0,
      1,
    ).ok,
  ).toBe(false);
});
it("第4オクテット内のプレフィックス境界も判定する", () => {
  const c = defaults();
  c[0].prefix = 29;
  c[0].gateway = "";
  c[1].ip = "192.168.1.9";
  expect(probe([["device0", "device1"]], c, 0, 1).text).toContain("未設定");
});
it("不正なIPv4、ネットワーク・放送アドレス、不正なゲートウェイと長さを拒否", () => {
  for (const diff of [
    { ip: "192.168.1.256" },
    { ip: "1..1.1" },
    { ip: "192.168.1.0" },
    { ip: "192.168.1.255" },
    { prefix: 0 },
    { prefix: 32 },
    { prefix: 24.5 },
    { gateway: "192.168.2.1" },
    { gateway: "192.168.1.5" },
  ])
    expect(validate({ ...defaults()[0], ...diff })).toBeTruthy();
  expect(validate({ ...defaults()[0], gateway: "" })).toBe("");
});
it("同じLANでルーターと宛先が重複したら成功させない", () => {
  const w = startJob();
  changeEquipment(w, 1);
  connect(w, "device0", "sw1");
  connect(w, "device1", "sw2");
  connect(w, "router", "sw3");
  w.configs[1].ip = "192.168.1.1";
  expect(probe(w.cables, w.configs, 0, 1).text).toContain("重複");
});
