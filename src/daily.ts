import { check, levels, neighbors, price, type Level } from "./model";

export function localDay(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
const cells = Array.from({ length: 20 }, (_, i) => i);
const limit = 32;

function candidate(random: (size: number) => number) {
  const start = random(20);
  // 既存経路と一箇所だけで接するマスを追加し、近道やループを防ぐ。
  const paths = new Map([[start, [start]]]);
  const size = 9 + random(5);
  while (paths.size < size) {
    const options = cells.filter((i) => {
      if (paths.has(i)) return false;
      const links = neighbors(i).filter((n) => paths.has(n));
      return links.length === 1 && (paths.size === 1 || links[0] !== start);
    });
    if (!options.length) return;
    const cell = options[random(options.length)];
    const parent = neighbors(cell).find((n) => paths.has(n))!;
    paths.set(cell, [...paths.get(parent)!, cell]);
  }
  const ends: number[] = [];
  const board = Array<number>(20).fill(0);
  for (const i of paths.keys()) {
    if (i === start) continue;
    const degree = neighbors(i).filter((n) => paths.has(n)).length;
    if (degree === 1) ends.push(i);
    else board[i] = degree === 2 ? 1 : 2;
  }
  // 一部の家だけが通る地点をネットワークの境界にする。
  const boundaries = cells.filter(
    (i) => board[i] !== 0 && ends.some((n) => !paths.get(n)!.includes(i)),
  );
  if (!boundaries.length) return;
  const router = boundaries[random(boundaries.length)];
  board[router] = 3;
  const remote = ends.filter((n) => paths.get(n)!.includes(router));
  const open = cells.filter((i) => !paths.has(i));
  const trees = Array.from(
    { length: 2 + random(3) },
    () => open.splice(random(open.length), 1)[0],
  );
  const level: Level = {
    title: "今日の配線",
    start,
    homes: ends.filter((n) => !remote.includes(n)),
    remote,
    trees,
    budget: board.reduce((sum, t) => sum + price[t], 0),
  };
  return { level, board };
}

export function generateDaily(day: string, attempts = limit) {
  let seed = Number(day.replaceAll("-", ""));
  const random = (size: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * size);
  };
  if (Number.isSafeInteger(seed) && seed > 0) {
    for (let i = 0; i < Math.min(attempts, limit); i++) {
      const puzzle = candidate(random);
      if (puzzle && check(puzzle.level, puzzle.board).stars === 3)
        return puzzle;
    }
  }
  return {
    level: { ...levels[5], title: "今日の配線" },
    board: Array.from("00000021300000000000", Number),
  };
}
