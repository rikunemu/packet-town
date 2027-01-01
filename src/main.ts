import { setupEngineer } from "./engineer";
import { decode, encode, transferKey, type Progress } from "./transfer";
import { setupTransfer } from "./transfer-ui";
import { arrange } from "./district";
import { generateDaily, localDay } from "./daily";
import { practice, explain } from "./ipv4";
import { street } from "./street";
import { unlocked, facilities } from "./district";
import { readLayout, recordBest } from "./layouts";
import Phaser from "phaser";
import { Town } from "./art";
import { levels, check, fixed, price } from "./model";
const engineer = setupEngineer();
const el = (s: string) => document.querySelector<HTMLElement>(s)!;
const dialog = document.querySelector("dialog")!;
const select = document.querySelector("select")!;
let date = localDay();
const firstPractice = levels.length + 1;
const maps = [...levels, generateDaily(date).level, ...practice];
const training = document.querySelector<HTMLButtonElement>("#training")!;
const key = "packet-town-v1";

const storageWarning = () => {
  el("#storage").textContent =
    "端末に保存できません。再読み込みで変更が失われる場合があります。";
};
function read(name: string) {
  try {
    return localStorage.getItem(name);
  } catch {
    storageWarning();
    return null;
  }
}
let stored = read(transferKey);
let imported: Progress | undefined;
if (stored !== null) {
  try {
    imported = decode(stored);
  } catch {
    storageWarning();
  }
}
// 取り込み後は全項目を一つのキーにまとめ、書き込み途中の混在を防ぐ。
function commit(data: Progress) {
  const code = encode(data);
  if (localStorage.getItem(transferKey) !== stored)
    throw new Error("別のタブで記録が更新されました");
  localStorage.setItem(transferKey, code);
  stored = code;
}
function save(name: string, value: unknown) {
  try {
    if (imported) commit(snapshot());
    else localStorage.setItem(name, JSON.stringify(value));
    return true;
  } catch {
    storageWarning();
    return false;
  }
}
const townKey = "packet-town-plots-v1";
let plots = imported?.plots;
const updateStreet = street(
  el("footer"),
  plots ? JSON.stringify(plots) : read(townKey),
  (next) => {
    plots = next;
    return save(townKey, next);
  },
);
const totalStars = () => levels.reduce((s, _, i) => s + (scores[i] || 0), 0);
const scores: Record<string, number> = {};
try {
  const previous = imported?.scores ?? JSON.parse(read(key) ?? "{}");
  for (const [id, stars] of Object.entries(previous)) {
    if (
      typeof stars === "number" &&
      Number.isInteger(stars) &&
      stars >= 1 &&
      stars <= 3
    )
      scores[id] = stars;
  }
} catch {}
const layoutKey = (i: number) => "packet-town-layout-v1-" + i;
const layouts =
  imported?.layouts ?? levels.map((_, i) => readLayout(i, read(layoutKey(i))));
const lastKey = "packet-town-stage-v1";
const last = imported ? String(imported.stage) : read(lastKey);
const restore = document.querySelector<HTMLButtonElement>("#best")!;
const id = (i: number) =>
  i >= firstPractice
    ? "ipv4-" + (i - firstPractice)
    : i === levels.length
      ? "daily-v2-" + date
      : String(i);
let index = Math.max(
  0,
  maps.findIndex((_, i) => !scores[id(i)]),
);
if (last !== null && levels.some((_, i) => String(i) === last))
  index = Number(last);
let board: number[] = Array(20).fill(0),
  history: number[][] = [],
  tool = 1,
  busy = false;
const town = new Town();
const tools = [
  ...document.querySelectorAll<HTMLButtonElement>("#tools button"),
];
const hints = [
  "置いたパーツを選んで撤去。",
  "空きマスをタップして配線。縦横の隣接マスは自動でつながります。",
  "同じ LAN でケーブルを3方向以上に分ける場所に置こう。",
  "異なる LAN を結ぶ機器。別のネットワーク宛ての通信だけが通る位置に置こう。",
];
const names = ["撤去", "ケーブル", "スイッチ", "ルーター"];
function choose(t: number) {
  tool = t;
  tools.forEach((b, i) =>
    b.setAttribute("aria-pressed", String((i + 1) % 4 === tool)),
  );
  el("#tip").textContent = hints[t];
}
tools.forEach((b, i) => (b.onclick = () => choose((i + 1) % 4)));
const cells = board.map((_, i) => {
  const cell = document.createElement("button");
  cell.onclick = () => {
    if (busy) return;
    const next = board.slice();
    next[i] = board[i] === tool ? 0 : tool;
    edit(next);
  };
  el("#grid").append(cell);
  return cell;
});
function render(packet = -1, result?: ReturnType<typeof check>) {
  const l = maps[index];
  const failure = result?.failure;
  el("#analysis").textContent =
    result && l.addresses ? explain(l.addresses) : "";
  town.paint(l, board, packet, failure?.path);
  el("#warning").textContent = failure ? result.message : "";
  el("#gold").textContent =
    board.reduce((c, t) => c + price[t], 0) + "G / ★★★ " + l.budget + "G";
  cells.forEach((c, i) => {
    const mark =
      failure?.target === i
        ? "×"
        : failure?.fault === i
          ? "!"
          : result?.routes.some((route) => route.at(-1) === i)
            ? "✓"
            : "";
    c.dataset.mark = mark;
    c.disabled = fixed(l, i) || busy;
    const dest = l.addresses?.destinations.findIndex((d) => d.cell === i) ?? -1;
    c.dataset.house = dest >= 0 ? String(dest + 1) : "";
    const label =
      l.addresses && i === l.start
        ? "送信元 " + l.addresses.source + "/24"
        : l.addresses && dest >= 0
          ? "家" + (dest + 1) + " " + l.addresses.destinations[dest].ip + "/24"
          : i === l.start
            ? "送信元 A"
            : l.homes.includes(i)
              ? "赤い家 A"
              : l.remote.includes(i)
                ? "紫の家 B"
                : l.trees.includes(i)
                  ? "木"
                  : board[i]
                    ? names[board[i]]
                    : "空き";
    c.setAttribute(
      "aria-label",
      Math.floor(i / 5) +
        1 +
        "行" +
        ((i % 5) + 1) +
        "列 " +
        label +
        (mark === "×"
          ? " 通信失敗"
          : mark === "!"
            ? " 要修正"
            : mark
              ? " 通信成功"
              : ""),
    );
  });
}
function edit(next: number[], keepHistory = true) {
  if (busy) return;
  if (keepHistory) history.push(board);
  board = next;
  if (layouts[index]) {
    layouts[index].draft = board.slice();
    save(layoutKey(index), layouts[index]);
  }
  choose(tool);
  render();
}
restore.onclick = () => {
  const best = layouts[index]?.best;
  if (best) edit(best.slice());
};
function showBest() {
  const best = layouts[index]?.best;
  restore.hidden = !layouts[index];
  restore.disabled = !best || busy;
  restore.textContent = best
    ? "ベスト復元 " + check(levels[index], best).cost + "G"
    : "ベスト未記録";
}
function load() {
  // 日付をまたいだ進行中の盤面と評価を混ぜないよう、面を開く時だけ更新する。
  if (index === levels.length) {
    const today = localDay();
    if (date !== today) {
      date = today;
      maps[index] = generateDaily(date).level;
    }
  }
  if (layouts[index]) {
    returnIndex = index;
    save(lastKey, index);
  }
  board = layouts[index]?.draft?.slice() ?? Array(20).fill(0);
  showBest();
  history = [];
  choose(1);
  refreshHeader();
  render();
}
function refreshHeader() {
  const l = maps[index];
  select.replaceChildren(
    ...maps.map(
      (m, i) =>
        new Option(
          (i >= firstPractice
            ? "IPv4 " + (i - firstPractice)
            : i === levels.length
              ? "日替わり"
              : String(i + 1).padStart(2, "0")) +
            " " +
            m.title +
            " " +
            "★".repeat(scores[id(i)] || 0),
          String(i),
        ),
    ),
  );
  select.selectedIndex = index;
  const total = totalStars();
  el("#rank").textContent = "★ " + total + "/30";
  plots = updateStreet(total);
  el("h1").textContent = l.title;
  training.textContent = l.addresses ? "本編へ" : "IPv4練習";
  el("#addresses").textContent = l.addresses
    ? [
        "送信元  " + l.addresses.source + "/24",
        ...l.addresses.destinations.map(
          (d, i) => "家" + (i + 1) + "     " + d.ip + "/24",
        ),
      ].join("\n")
    : "";
  el("#goal").textContent = l.addresses
    ? "送信元と家のIPアドレスを比べて配線しよう。練習の星は本編とは別です。"
    : (index === levels.length ? date + " の日替わり　" : "") +
      "青いサーバー A と全ての家をつなごう。" +
      (l.remote.length
        ? "赤い屋根は LAN A、紫の屋根は LAN B。"
        : "赤い屋根は同じ LAN A です。");
}
let returnIndex = 0;
training.onclick = () => {
  if (busy) return;
  if (index < firstPractice) {
    const next = practice.findIndex((_, i) => !scores[id(i + firstPractice)]);
    index = firstPractice + Math.max(0, next);
  } else index = returnIndex;
  load();
};
select.onchange = () => {
  index = select.selectedIndex;
  load();
};
el("#undo").onclick = () => {
  if (!busy) {
    const prev = history.pop();
    if (prev) edit(prev, false);
  }
};
el("#reset").onclick = () => {
  if (!busy) {
    choose(1);
    edit(Array(20).fill(0));
  }
};
function popup(title: string, text: string, win = false) {
  el("dialog h2").textContent = title;
  el("dialog p").textContent = text;
  el("#next").hidden = !win;
  el("#next").textContent =
    index === maps.length - 1
      ? "本編へ ▶"
      : index >= firstPractice
        ? "次の練習へ ▶"
        : "次の街へ ▶";
  dialog.showModal();
}
el("#help").onclick = () =>
  popup(
    "配線のコツ",
    "パーツを選び、空きマスに置きます。同じものをもう一度置くと撤去できます。木は通れません。青いサーバーの出口は1つです。\n\n" +
      hints.slice(2).join("\n") +
      "\n\n最短ホップの経路で判定します。目標額以内で星3つ、超過3Gまでで星2つ。\n数字1〜4でパーツ選択、Tでテスト。",
  );
el("#close").onclick = () => dialog.close();
el("#next").onclick = () => {
  dialog.close();
  index =
    index === levels.length
      ? 0
      : index === maps.length - 1
        ? returnIndex
        : index + 1;
  load();
};
el("#run").onclick = async () => {
  if (busy) return;
  engineer.lock(true);
  busy = training.disabled = select.disabled = true;
  showBest();
  const result = check(maps[index], board);
  el("#tip").textContent = "パケットを送信中…";
  render();
  const attempts = result.failure
    ? [...result.routes, result.failure.path]
    : result.routes;
  for (const route of attempts)
    for (const i of route) {
      render(i);
      await new Promise<void>((resolve) => town.time.delayedCall(190, resolve));
    }
  engineer.lock(false);
  busy = training.disabled = select.disabled = false;
  showBest();
  render(-1, result);
  el("#tip").textContent = result.message;
  if (!result.stars) {
    el("#tip").textContent = ["× 届かなかった家", "! 修正箇所", "✓ 通信済み"]
      .filter(
        (_, i) =>
          [
            result.failure?.target != null,
            result.failure?.fault != null,
            result.routes.length > 0,
          ][i],
      )
      .join("　");
    return;
  }
  const before = unlocked(totalStars());
  scores[id(index)] = Math.max(scores[id(index)] || 0, result.stars);
  const improved = layouts[index] && recordBest(index, layouts[index], board);
  const saved = save(key, scores);
  if (improved) {
    save(layoutKey(index), layouts[index]);
    showBest();
  }
  refreshHeader();
  popup(
    "通信成功！ " + "★".repeat(result.stars),
    (unlocked(totalStars()) > before
      ? facilities[before].name + "を解放！ 下の街で移動できます。\n"
      : "") +
      result.cost +
      "G で全ての家に届きました。" +
      (improved ? "自己ベストを更新！\n" : "") +
      (maps[index].addresses
        ? "\n" + explain(maps[index].addresses!)
        : maps[index].remote.length
          ? "ルーターが別の LAN へパケットを転送しました。"
          : board.includes(2)
            ? "スイッチは同じ LAN 内の機器をつなぎます。"
            : "同じ LAN 内の通信にはルーターが不要です。") +
      (saved ? "" : " この端末には保存できません。"),
    true,
  );
};
window.onkeydown = (e) => {
  if (engineer.active() || dialog.open || busy || e.target === select) return;
  if (/^[1-4]$/.test(e.key)) choose(Number(e.key) % 4);
  if (e.key.toLowerCase() === "t") el("#run").click();
};
function snapshot(): Progress {
  return {
    scores,
    layouts,
    plots: arrange(totalStars(), plots),
    stage: returnIndex,
  };
}
setupTransfer(snapshot, commit, () => busy);
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "game",
  width: 200,
  height: 160,
  scene: town,
  pixelArt: true,
  banner: false,
  callbacks: { preBoot: (game) => game.events.once("readyTown", load) },
});
