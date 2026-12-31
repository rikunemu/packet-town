import { expect, it } from "vitest";
import { practice, prefix, explain } from "../src/ipv4";
import { check, fixed } from "../src/model";
it("先頭3オクテットのいずれが違っても別ネットワーク", () => {
  const from = prefix("192.168.1.5");
  expect(prefix("192.168.1.8")).toBe(from);
  for (const ip of ["10.168.1.5", "192.167.1.5", "192.168.2.8"])
    expect(prefix(ip)).not.toBe(from);
});
it("同じ配線でも宛先によりルーターの要否が変わる", () => {
  const b = Array(20).fill(0);
  b[6] = b[7] = b[8] = 1;
  expect(check(practice[1], b).stars).toBe(0);
  b[8] = 3;
  expect(check(practice[0], b).stars).toBe(0);
  b[6] = 3;
  expect(check(practice[2], b).failure?.target).toBe(1);
  expect(explain(practice[2].addresses!)).toContain("192.168.1 ≠ 192.168.2");
});
[
  [1, 1, 1],
  [1, 1, 3],
  [2, 1, 3],
].forEach((parts, i) =>
  it("練習" + (i + 1) + "の星3解", () => {
    const b = Array(20).fill(0);
    b.splice(6, 3, ...parts);
    expect(b.every((v, j) => !v || !fixed(practice[i], j))).toBe(true);
    expect(check(practice[i], b).stars).toBe(3);
  }),
);
