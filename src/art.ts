import Phaser from "phaser";
import { neighbors, type Level } from "./model";
export class Town extends Phaser.Scene {
  g!: Phaser.GameObjects.Graphics;
  create() {
    this.g = this.add.graphics();
    this.game.events.emit("readyTown");
  }
  paint(l: Level, b: number[], packet = -1, failedPath: number[] = []) {
    const g = this.g.clear();
    const ink = 0x213c4c;
    const rect = (x: number, y: number, w: number, h: number, c: number) =>
      g.fillStyle(c).fillRect(x, y, w, h);
    const active = (i: number) =>
      b[i] || i === l.start || l.homes.includes(i) || l.remote.includes(i);
    for (let i = 0; i < 20; i++) {
      const x = (i % 5) * 40,
        y = Math.floor(i / 5) * 40;
      rect(x, y, 40, 40, i % 2 ? 0x9bdb84 : 0x8ed17e);
      for (let j = 0; j < 5; j++) {
        const a = x + ((i * 7 + j * 13) % 36),
          d = y + ((j * 17 + i * 11) % 36);
        rect(a, d, 3, 2, 0x65b977);
        rect(a + 1, d - 1, 1, 2, j === 1 ? 0xfff59b : 0xbce891);
      }
    }
    for (let i = 0; i < 20; i++) {
      const x = (i % 5) * 40 + 20,
        y = Math.floor(i / 5) * 40 + 20;
      if (active(i))
        for (const n of neighbors(i).filter(active)) {
          const dx = Math.sign((n % 5) - (i % 5)),
            dy = Math.sign(Math.floor(n / 5) - Math.floor(i / 5));
          for (const r of [4, 2])
            rect(
              x - r + Math.min(0, dx * 20),
              y - r + Math.min(0, dy * 20),
              2 * r + 20 * Math.abs(dx),
              2 * r + 20 * Math.abs(dy),
              r === 4 ? ink : 0xffcf52,
            );
        }
      const box = (a: number, d: number, w: number, h: number, c: number) => {
        rect(x + a - 1, y + d - 1, w + 2, h + 2, ink);
        rect(x + a, y + d, w, h, c);
      };
      if (l.trees.includes(i)) {
        rect(x - 11, y + 10, 23, 4, 0x60ac69);
        box(-2, 4, 5, 9, 0xa96c41);
        for (let j = 0; j < 3; j++) {
          const w = 11 - j * 2,
            t = 4 - j * 7;
          box(-w, t, w * 2, 5, 0x167361);
          rect(x - w + 2, y + t - 3, 2 * w - 4, 6, 0x249661);
          rect(x - w + 3, y + t - 3, w - 2, 3, 0x67c456);
        }
      } else if (i === l.start || b[i] >= 2) {
        const server = i === l.start;
        for (let j = 0; j < (server ? 3 : 1); j++) {
          const t = (server ? 5 : -4) - j * 8;
          box(
            -12,
            t,
            24,
            8,
            server ? 0x427cba : b[i] === 2 ? 0x29797f : 0x9254c7,
          );
          rect(x - 12, y + t, 24, 2, 0xa5e5ff);
          rect(x - 9, y + t + 4, 10, 2, ink);
          rect(x + 6, y + t + 4, 3, 2, 0xffed76);
        }
        if (b[i] === 3) for (const a of [-9, 8]) rect(x + a, y - 12, 2, 9, ink);
      } else if (active(i) && !b[i]) {
        box(-11, -3, 22, 16, 0xffedc0);
        box(-3, 3, 6, 10, 0xb06a48);
        for (const a of [-9, 5]) box(a, 2, 4, 5, 0x82d9ff);
        for (let j = 0; j < 6; j++)
          box(
            -14 + j * 2,
            -4 - j * 2,
            28 - j * 4,
            2,
            l.addresses ? 0x198977 : l.remote.includes(i) ? 0xa46ae2 : 0xef654d,
          );
      } else if (b[i]) box(-4, -4, 8, 8, 0xffcf52);
      if (i === packet) {
        box(-7, -6, 14, 11, 0xffffff);
        for (let j = 0; j < 6; j++) {
          rect(x - 6 + j, y - 5 + j, 2, 2, ink);
          rect(x + 5 - j, y - 5 + j, 2, 2, ink);
        }
      }
    }

    // 接続部分だけに点線を重ね、機器の絵を残す。
    for (let k = 1; k < failedPath.length; k++) {
      const from = failedPath[k - 1],
        to = failedPath[k];
      const dx = (to % 5) - (from % 5),
        dy = Math.floor(to / 5) - Math.floor(from / 5);
      for (const offset of [14, 20, 26]) {
        const x = (from % 5) * 40 + 20 + dx * offset,
          y = Math.floor(from / 5) * 40 + 20 + dy * offset;
        rect(x - 2, y - 2, 4, 4, 0xb41440);
      }
    }
  }
}
