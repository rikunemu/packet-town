import { arrange, facilities, move, unlocked, type Plots } from "./district";

// 1文字が1ドット。各施設の外壁と窓を共通の色で描く。
const sprites = [
  `      rr
      rrrr
      k
   kkkkkkk
  krrrrrrrk
 krrrrrrrrrk
krrrrrrrrrrrk
kkkkkkkkkkkkk
 kwbbwwwbbwk
 kwwwrrrwwwk
 kwwwrkrwwwk
 kwwwrkrwwwk
 kkkkkkkkkkk`,
  `      k
     kyk
   kkyyykk
 kkyyyyyyykk
kwwwwwwwwwwwk
kkkkkkkkkkkkk
 kwkbkwkbkwk
 kwkbkwkbkwk
 kwkbkwkbkwk
 kwkbkwkbkwk
 kwwwwwwwwwk
kyyyyyyyyyyyk
kkkkkkkkkkkkk`,
  `  b   r   b
 b  b k b  b
 b b kyk b b
 b  b k b  b
  b  krk  b
     kwk
    krrrk
    kw kw
    kkrkk
   krk krk
   kw   wk
  krkkkkkrk
  kk     kk`,
  `         b
    kk  b
   kbbk
  kbbbbk
 kbbbbbbk
 kkkkkkkk
 kwbwbwwkkkk
 kwbwbwkwbbbk
 kwbwbwkkkkkk
 kwwwwwkwbwbk
 kkkkkkkwbwbk
 kwbbwwkwwwwk
 kkkkkkkkkkkk`,
  `      r
     krk
    krrrk
    kwwwk
    kwbwk
    kwwwk
   rkwywkr
  rrkwwwkrr
  rrkkkkkrr
  rk yry kr
     yry
 kkkkkkkkkkk
kyykyykyykyyk`,
  `





      g
     ggg
    ggggg
     ggg
   ggggggg
  ggggggggg
      k
      k`,
];
const colors: Record<string, string> = {
  k: "#213c4c",
  b: "#4bc5ed",
  y: "#ffd35a",
  r: "#ed5c4a",
  w: "#fff8de",
  g: "#288959",
};
function paint(canvas: HTMLCanvasElement, id: number | null) {
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 13, 13);
  sprites[id ?? 5].split("\n").forEach((line, y) =>
    [...line].forEach((code, x) => {
      if (colors[code]) {
        ctx.fillStyle = colors[code];
        ctx.fillRect(x, y, 1, 1);
      }
    }),
  );
}
export function street(
  root: HTMLElement,
  raw: string | null,
  persist: (plots: Plots) => boolean,
) {
  let previous: unknown;
  try {
    previous = JSON.parse(raw ?? "null");
  } catch {
    previous = null;
  }
  let plots: Plots = [];
  let selected: number | null = null;
  const notice = root.querySelector<HTMLElement>("#directions")!;
  const buttons = Array.from(facilities, (_, i) => {
    const button = document.createElement("button");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 13;
    const name = document.createElement("span");
    button.append(canvas, name);
    root.querySelector("#plots")!.append(button);
    button.onclick = () => {
      if (selected === null) {
        if (plots[i] === null) return;
        selected = i;
      } else {
        if (selected !== i) {
          plots = move(plots, selected, i);
          root.querySelector<HTMLElement>("#townSave")!.textContent = persist(
            plots,
          )
            ? ""
            : "配置を保存できませんでした。";
        }
        selected = null;
      }
      draw();
    };
    return { button, canvas, name };
  });
  function draw() {
    buttons.forEach(({ button, canvas, name }, i) => {
      const id = plots[i];
      name.textContent = id === null ? "空き地" : facilities[id].name;
      button.setAttribute("aria-label", `区画${i + 1} ${name.textContent}`);
      button.setAttribute("aria-pressed", String(i === selected));
      button.disabled = id === null && selected === null;
      paint(canvas, id);
    });
    notice.textContent =
      selected !== null
        ? "移動先を選択。施設同士は入れ替え、同じ区画でキャンセル。"
        : plots.every((x) => x === null)
          ? "配線パズルで星を集めて街を育てよう。"
          : "施設を選んで移動・入れ替え";
  }
  return (stars: number) => {
    plots = arrange(stars, plots.length ? plots : previous);
    const next = facilities[unlocked(stars)];
    root.querySelector("#district")!.textContent = [
      "小さな村",
      "住宅街",
      "商業都市",
      "未来都市",
    ][Math.floor(stars / 10)];
    root.querySelector("#target")!.textContent = next
      ? `${next.name}まで あと★${next.stars - stars}`
      : "全施設を解放！";
    draw();
    return plots;
  };
}
