import type { AddressBook } from "./ipv4";
export const price = [0, 1, 3, 5];
export type Level = {
  addresses?: AddressBook;
  title: string;
  start: number;
  homes: number[];
  remote: number[];
  trees: number[];
  budget: number;
};
function map(
  title: string,
  start: number,
  homes: number[],
  remote: number[],
  trees: number[],
  budget: number,
): Level {
  return { title, start, homes, remote, trees, budget };
}
export const levels = [
  map("はじめての配線", 5, [9], [], [2, 12, 18], 3),
  map("森のう回路", 5, [9], [], [7, 12, 17], 5),
  map("二軒の分岐", 5, [2, 9], [], [14, 16], 5),
  map("村の集会所", 10, [1, 9, 16], [], [3, 12], 10),
  map("隣町への出口", 5, [], [9], [2, 13], 7),
  map("ふたつの LAN", 5, [1], [9], [12, 17], 9),
  map("丘の住宅街", 0, [10], [4, 14], [2, 12], 15),
  map("森の向こう側", 15, [0, 12], [4, 19], [7, 9], 20),
  map("港の分岐点", 9, [3, 18], [0, 15], [2, 17], 20),
  map("街をひとつに", 10, [0, 16, 2], [4, 14, 19], [7], 21),
];
export function daily(date: string) {
  let seed = Number(date.replaceAll("-", ""));
  const rand = () => (seed = (seed * 16807) % 2147483647);
  const base = levels[5 + (rand() % 5)];
  const flip = rand() % 4;
  const transform = (i: number) =>
    (flip & 1 ? 4 - (i % 5) : i % 5) +
    (flip & 2 ? 15 - i + (i % 5) : i - (i % 5));
  return map(
    "今日の配線",
    transform(base.start),
    base.homes.map(transform),
    base.remote.map(transform),
    base.trees.map(transform),
    base.budget,
  );
}
export function neighbors(i: number) {
  return [
    i - 5,
    i + 5,
    ...(i % 5 ? [i - 1] : []),
    ...(i % 5 < 4 ? [i + 1] : []),
  ].filter((n) => n >= 0 && n < 20);
}
export function fixed(l: Level, i: number) {
  return [l.start, ...l.homes, ...l.remote, ...l.trees].includes(i);
}
export function check(l: Level, b: number[]) {
  const routes: number[][] = [];
  const cost = b.reduce((sum, id) => sum + price[id], 0);
  const fail = (
    message: string,
    target: number | null,
    fault: number | null,
    path: number[] = [],
  ) => ({
    message,
    routes,
    failure: { target, fault, path },
    stars: 0,
    cost,
  });
  const queue = [[l.start]],
    paths = new Map([[l.start, queue[0]]]);

  for (const path of queue) {
    const i = path.at(-1)!;

    if (l.homes.includes(i) || l.remote.includes(i)) continue;
    const links = neighbors(i).filter(
      (n) =>
        b[n] || n === l.start || l.homes.includes(n) || l.remote.includes(n),
    );
    if (links.length > (i === l.start ? 1 : b[i] === 1 ? 2 : 4))
      return fail(
        i === l.start
          ? "送信元のポートは1つ。分岐は隣の機器で行おう。"
          : "ケーブルだけでは分岐できません。分岐点にスイッチを置こう。",
        null,
        i,
        path,
      );
    for (const n of links) {
      if (paths.has(n)) continue;
      const next = [...path, n];
      paths.set(n, next);
      queue.push(next);
    }
  }
  for (const n of [...l.homes, ...l.remote]) {
    const path = paths.get(n);
    if (!path)
      return fail(
        "未接続の家があります。縦横に隣り合うように線を延ばそう。",
        n,
        null,
      );
    const routers = path.filter((i) => b[i] === 3);
    if (l.remote.includes(n) && !routers.length)
      return fail(
        l.addresses
          ? "× の家へ向かう経路にルーターを置こう。"
          : "B は別のネットワーク。B に向かう途中にルーターを置こう。",
        n,
        null,
        path,
      );
    if (l.homes.includes(n) && routers.length)
      return fail(
        l.addresses
          ? "× の家へはルーターを通さずに配線しよう。"
          : "A は送信元と同じ LAN。ルーターを通さず、分岐にはスイッチを使おう。",
        n,
        routers[0],
        path,
      );
    routes.push(path);
  }
  return {
    routes,
    failure: null,
    cost,
    message: "通信成功！",
    stars: 1 + Number(cost <= l.budget + 3) + Number(cost <= l.budget),
  };
}
