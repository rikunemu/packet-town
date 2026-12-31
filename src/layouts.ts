import { check, fixed, levels, price } from "./model";

type Layout = { draft?: number[]; best?: number[] };

export function readLayout(index: number, raw: string | null): Layout {
  const level = levels[index];
  function valid(value: unknown): value is number[] {
    return (
      Array.isArray(value) &&
      value.length === 20 &&
      value.every(
        (part, i) =>
          Number.isInteger(part) &&
          part >= 0 &&
          part < price.length &&
          (!fixed(level, i) || part === 0),
      )
    );
  }
  try {
    const data = JSON.parse(raw ?? "{}");
    return {
      draft: valid(data?.draft) ? data.draft : undefined,
      best:
        valid(data?.best) && check(level, data.best).stars
          ? data.best
          : undefined,
    };
  } catch {
    return {};
  }
}

export function recordBest(index: number, layout: Layout, board: number[]) {
  const result = check(levels[index], board);
  if (
    !result.stars ||
    (layout.best && check(levels[index], layout.best).cost <= result.cost)
  )
    return false;
  layout.best = board.slice();
  return true;
}
