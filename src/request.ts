import { devices, targets } from "./floor-plan";
export const homeRequest = {
  site: "自宅・母屋と離れ",
  title: "空きポートは、あと1つ",
  purpose: "仕事用PCとゲーム機を、同じ家庭内LANに有線でつなぎたいです。",
  constraint: "家庭用ルーターの空きLANポートは1つ。予算は6Gです。",
  devices: targets.map((i) => devices[i].name),
  budget: 6,
  equipment: [
    { name: "直結", price: 0, ports: 1 },
    { name: "5ポート", price: 3, ports: 5 },
    { name: "8ポート", price: 6, ports: 8 },
  ],
};
export type Wiring = { equipment: number; connected: boolean[] };
export function startJob(): Wiring {
  return { equipment: 0, connected: homeRequest.devices.map(() => false) };
}
export function evaluateJob(wiring: Wiring) {
  const job = homeRequest;
  const device = job.equipment[wiring.equipment];
  // スイッチを設置するとルーターとの接続に1ポートとケーブル1本を使う。
  const uplink = wiring.equipment === 0 ? 0 : 1;
  const capacity = device.ports - uplink;
  const cables = wiring.connected.filter(Boolean).length + uplink;
  const cost = device.price + cables;
  let used = 0;
  const results = job.devices.map((name, i) => {
    if (!wiring.connected[i])
      return { ok: false, text: name + "のケーブルが未接続です。" };
    if (++used > capacity)
      return {
        ok: false,
        text: name + "の接続先がありません。スイッチでポートを増やそう。",
      };
    return { ok: true, text: name + "が家庭内LANに接続できました。" };
  });
  results.push({
    ok: cost <= job.budget,
    text:
      cost <= job.budget
        ? "予算内です。"
        : `予算を${cost - job.budget}G超過。必要なポート数を見直そう。`,
  });
  return {
    cost,
    cables,
    capacity,
    results,
    success: results.every((r) => r.ok),
  };
}
