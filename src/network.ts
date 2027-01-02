import type { Cable } from "./request";
export type Config = { ip: string; prefix: number; gateway: string };
export const router = "192.168.1.1";
export const remoteHost = "192.168.2.8";
export function defaults(): Config[] {
  return [5, 8, 12].map((n) => ({
    ip: "192.168.1." + n,
    prefix: 24,
    gateway: router,
  }));
}
function numeric(ip: string) {
  const parts = ip.split(".");
  if (
    parts.length !== 4 ||
    parts.some((x) => !/^(0|[1-9]\d{0,2})$/.test(x) || Number(x) > 255)
  )
    return NaN;
  return parts.reduce((n, x) => n * 256 + Number(x), 0);
}
function sameNetwork(source: Config, target: string) {
  const size = 2 ** (32 - source.prefix);
  return (
    Math.floor(numeric(source.ip) / size) === Math.floor(numeric(target) / size)
  );
}
function invalidHost(ip: string, prefix: number) {
  const n = numeric(ip);
  if (!Number.isFinite(n)) return "0〜255の整数4つをドットで区切ってください。";
  const first = Math.floor(n / 2 ** 24);
  if (!first || first === 127 || first >= 224)
    return "通常のLAN端末に割り当てられないアドレスです。";
  const size = 2 ** (32 - prefix);
  if (n % size === 0) return "ネットワークアドレスは使えません。";
  if (n % size === size - 1) return "ブロードキャストアドレスは使えません。";
  return "";
}
export function validate(c: Config) {
  if (!Number.isInteger(c.prefix) || c.prefix < 1 || c.prefix > 30)
    return "この家庭用LANではプレフィックス長を1〜30の整数にしてください。";
  const error = invalidHost(c.ip, c.prefix);
  if (error) return "IPv4：" + error;
  if (c.gateway) {
    const problem = invalidHost(c.gateway, c.prefix);
    if (problem) return "ゲートウェイ：" + problem;
    if (c.gateway === c.ip) return "自分自身をゲートウェイにはできません。";
    if (!sameNetwork(c, c.gateway))
      return "ゲートウェイは端末と同じサブネット内で指定してください。";
  }
  return "";
}
// 同一スイッチの端子は同じL2セグメント。端末を中継点にはしない。
export function linked(cables: Cable[], from: string, to: string) {
  const node = (port: string) => port.replace(/^(sw(?:[A-Z])?)\d+$/, "$1");
  const seen = new Set([from]);
  for (const current of seen) {
    for (const [a, b] of cables) {
      if (node(a) === current) seen.add(node(b));
      if (node(b) === current) seen.add(node(a));
    }
  }
  return seen.has(to);
}
const fail = (text: string) => ({ ok: false, text });
export function probe(
  cables: Cable[],
  configs: Config[],
  source: number,
  target: number | "router" | "remote",
) {
  const src = configs[source],
    port = "device" + source;
  const ip =
    target === "remote"
      ? remoteHost
      : target === "router"
        ? router
        : configs[target].ip;
  const directly = sameNetwork(src, ip);
  const hop = directly ? ip : src.gateway;
  const route = directly ? "直接送信 → " + ip : "次ホップ → " + hop;
  if (!hop)
    return fail(ip + " は別サブネットです。既定ゲートウェイが未設定です。");
  if (src.ip === ip) return fail("送信元と宛先のIPアドレスが重複しています。");
  if (
    configs.some(
      (c, i) =>
        i !== source &&
        linked(cables, port, "device" + i) &&
        [src.ip, hop].includes(c.ip) &&
        i !== target,
    ) ||
    ((src.ip === router || (typeof target === "number" && ip === router)) &&
      linked(cables, port, "router"))
  )
    return fail("同じLAN内でIPアドレスが重複しています。");
  if (directly) {
    if (target === "remote")
      return fail(
        route +
          "。別回線にいるため直接届きません。プレフィックス長を確認しよう。",
      );
    if (
      !linked(cables, port, target === "router" ? "router" : "device" + target)
    )
      return fail(route + "。同じサブネットでも配線がつながっていません。");
    return { ok: true, text: route + "。ゲートウェイは不要です。" };
  }
  if (hop !== router)
    return fail(route + "。家庭用ルーターのアドレスと違います。");
  if (!linked(cables, port, "router"))
    return fail(route + "。ルーターまでの配線がありません。");
  if (!src.ip.startsWith("192.168.1.") || invalidHost(src.ip, 24))
    return fail(route + "。ルーターのLAN側（/24）から応答できません。");
  if (target !== "remote")
    return fail(route + "。宅内宛てです。IPとプレフィックス長を確認しよう。");
  return {
    ok: true,
    text: route + " → " + ip + "。ルーターを経由して送信します。",
  };
}
