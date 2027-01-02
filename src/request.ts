import { defaults, probe, type Config } from "./network";
import { devices, targets } from "./floor-plan";
export const homeRequest = {
  site: "自宅・母屋と離れ",
  title: "空きポートは、あと1つ",
  purpose: "仕事用PCとゲーム機を、同じ家庭内LANに有線でつなぎたいです。",
  constraint: "家庭用ルーターの空きLANポートは1つ。予算は6Gです。",
  devices: targets.map((i) => devices[i].name),
  budget: 6,
  equipment: [
    { name: "直結", price: 0, ports: 0 },
    { name: "5ポート", price: 3, ports: 5 },
    { name: "8ポート", price: 6, ports: 8 },
  ],
};
export type Cable = [string, string];
export type Wiring = { equipment: number; cables: Cable[]; configs: Config[] };
export function startJob(): Wiring {
  return { equipment: 0, cables: [], configs: defaults() };
}
export const terminals = [
  "router",
  ...devices.flatMap((device, i) =>
    device.icon === "router" ? [] : ["device" + i],
  ),
];
export function portLabel(port: string) {
  if (port === "router") return "ルーター LAN1";
  if (port.startsWith("sw")) return "SW " + port.slice(2);
  return devices[Number(port.slice(6))].name + " LAN";
}
export function switchPorts(equipment: number) {
  return Array.from(
    { length: homeRequest.equipment[equipment].ports },
    (_, i) => "sw" + (i + 1),
  );
}
export function peer(w: Wiring, port: string) {
  const cable = w.cables.find((c) => c.includes(port));
  return cable?.find((p) => p !== port);
}
export function changeEquipment(w: Wiring, index: number) {
  const next = switchPorts(index);
  if (
    w.cables.some((c) => c.some((p) => p.startsWith("sw") && !next.includes(p)))
  )
    return false;
  w.equipment = index;
  return true;
}
export function connect(w: Wiring, a: string, b: string) {
  const ports = [...terminals, ...switchPorts(w.equipment)];
  if (!ports.includes(a) || !ports.includes(b)) return "存在しないポートです。";
  if (a === b || (a.startsWith("sw") && b.startsWith("sw")))
    return "別の機器のポートを選んでください。";
  if (peer(w, a) || peer(w, b))
    return "使用中です。先にケーブルを抜いてください。";
  w.cables.push([a, b]);
  return "";
}
export function disconnect(w: Wiring, port: string) {
  w.cables = w.cables.filter((c) => !c.includes(port));
}
export function evaluateJob(wiring: Wiring) {
  const job = homeRequest;
  const cables = wiring.cables.length;
  const cost = job.equipment[wiring.equipment].price + cables;
  const uplink = peer(wiring, "router")?.startsWith("sw");
  const results = job.devices.map((name, i) => {
    const other = peer(wiring, "device" + targets[i]);
    if (!other) return { ok: false, text: name + "のケーブルが未接続です。" };
    if (other.startsWith("sw") && !uplink)
      return {
        ok: false,
        text: name + "の接続先のスイッチとルーターをつなごう。",
      };
    if (other !== "router" && !other.startsWith("sw"))
      return {
        ok: false,
        text: name + "が端末同士の直結です。ルーターへ届きません。",
      };
    const config = wiring.configs[targets[i]];
    if (config.prefix !== 24 || !config.ip.startsWith("192.168.1."))
      return {
        ok: false,
        text: name + "の設定を家庭内の 192.168.1.0/24 に合わせよう。",
      };
    const result = probe(wiring.cables, wiring.configs, targets[i], "router");
    if (!result.ok) return { ok: false, text: name + "：" + result.text };
    return {
      ok: true,
      text: name + "が家庭内LANに接続できました。" + result.text,
    };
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

    results,
    success: results.every((r) => r.ok),
  };
}
