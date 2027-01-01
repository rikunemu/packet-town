import { arrange, facilities, type Plots } from "./district";
import { levels } from "./model";
import { readLayout } from "./layouts";

export type Progress = {
  scores: Record<string, number>;
  layouts: ReturnType<typeof readLayout>[];
  plots: Plots;
  stage: number;
};
export const transferKey = "packet-town-progress-v1";
const limit = 128 * 1024;
function validId(id: string) {
  if (/^(?:[0-9]|ipv4-[0-2])$/.test(id)) return true;
  const day = id.replace(/^daily-v2-/, "");
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return false;
  const d = new Date(day);
  return Number.isFinite(d.getTime()) && d.toISOString().startsWith(day);
}
const total = (data: Progress) =>
  levels.reduce((s, _, i) => s + (data.scores[i] || 0), 0);
function invalid(): never {
  throw new Error("引き継ぎコードが不正です。全文をコピーし直してください。");
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validate(data: Progress) {
  if (
    !object(data) ||
    Object.keys(data).sort().join(",") !== "layouts,plots,scores,stage" ||
    !Number.isInteger(data.stage) ||
    !levels[data.stage] ||
    !object(data.scores) ||
    !Array.isArray(data.layouts) ||
    data.layouts.length !== levels.length
  )
    invalid();
  for (const [id, value] of Object.entries(data.scores)) {
    if (!validId(id) || ![1, 2, 3].includes(value)) invalid();
  }
  data.layouts.forEach((layout, i) => {
    if (!object(layout)) invalid();
    const parsed = readLayout(i, JSON.stringify(layout));
    for (const key of Object.keys(layout)) {
      if ((key !== "draft" && key !== "best") || !parsed[key]) invalid();
    }
  });
  if (
    !Array.isArray(data.plots) ||
    JSON.stringify(arrange(total(data), data.plots)) !==
      JSON.stringify(data.plots)
  )
    invalid();
  return data;
}
// 転記ミス検出用のチェックサム。コードは暗号化されていない。
function checksum(text: string) {
  let a = 1,
    b = 0;
  for (let i = 0; i < text.length; i++) {
    a = (a + text.charCodeAt(i)) % 65521;
    b = (b + a) % 65521;
  }
  return (b * 65536 + a).toString(16).padStart(8, "0");
}
export function encode(data: Progress) {
  const json = JSON.stringify(data);
  validate(JSON.parse(json));
  const body = btoa(json);
  const code = "PT1." + body + "." + checksum(body);
  if (code.length > limit) invalid();
  return code;
}
export function decode(code: string): Progress {
  if (code.length > limit) invalid();
  const match = /^PT1\.([A-Za-z0-9+/]+={0,2})\.([a-f0-9]{8})$/.exec(
    code.trim(),
  );
  if (!match || checksum(match[1]) !== match[2]) invalid();
  try {
    return validate(JSON.parse(atob(match[1])));
  } catch {
    return invalid();
  }
}
export function summary(data: Progress) {
  const keys = Object.keys(data.scores);
  const ipv4 = keys
    .filter((k) => k.startsWith("ipv4-"))
    .reduce((n, k) => n + data.scores[k], 0);
  const daily = keys.filter(
    (k) => k.includes("-") && !k.startsWith("ipv4-"),
  ).length;
  return `本編 ★${total(data)}　IPv4 ★${ipv4}　日替わり ${daily}日
作業中 ${data.layouts.filter((l) => l.draft).length}面・ベスト ${data.layouts.filter((l) => l.best).length}面
${data.plots.map((i) => (i === null ? "空" : facilities[i].name)).join(" / ")}`;
}
