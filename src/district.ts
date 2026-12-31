export const facilities = [
  { name: "郵便局", stars: 3 },
  { name: "図書館", stars: 6 },
  { name: "通信塔", stars: 12 },
  { name: "研究所", stars: 20 },
  { name: "宇宙港", stars: 30 },
];
export type Plots = (number | null)[];
export function unlocked(stars: number) {
  return facilities.filter((f) => stars >= f.stars).length;
}
export function arrange(stars: number, previous: unknown): Plots {
  const count = unlocked(stars);
  const plots: Plots = facilities.map(() => null);
  if (Array.isArray(previous)) {
    previous.slice(0, plots.length).forEach((id, i) => {
      if (Number.isInteger(id) && id >= 0 && id < count && !plots.includes(id))
        plots[i] = id;
    });
  }
  for (let id = 0; id < count; id++) {
    if (!plots.includes(id)) plots[plots.indexOf(null)] = id;
  }
  return plots;
}
export function move(plots: Plots, from: number, to: number) {
  const next = plots.slice();
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
