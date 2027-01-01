import type { Level } from "./model";

export type AddressBook = {
  source: string;
  destinations: { cell: number; ip: string }[];
};
export function prefix(ip: string) {
  return ip.split(".").slice(0, 3).join(".");
}
function exercise(
  title: string,
  start: number,
  budget: number,
  destinations: AddressBook["destinations"],
): Level {
  const source = "192.168.1.5";
  const homes: number[] = [],
    remote: number[] = [];
  for (const { cell, ip } of destinations) {
    const group = prefix(source) === prefix(ip) ? homes : remote;
    group.push(cell);
  }
  return {
    title,
    start,
    homes,
    remote,
    trees: [2, 12, 17],
    budget,
    addresses: { source, destinations },
  };
}
export const practice = [
  exercise("東の家", 5, 3, [{ cell: 9, ip: "192.168.1.8" }]),
  exercise("西の家", 9, 7, [{ cell: 5, ip: "192.168.2.8" }]),
  exercise("二つの宛先", 5, 9, [
    { cell: 9, ip: "192.168.2.8" },
    { cell: 1, ip: "192.168.1.8" },
  ]),
];
export function explain(book: AddressBook) {
  const from = prefix(book.source);
  return (
    "/24 では先頭の3つの数を比較します。\n" +
    book.destinations
      .map(({ ip }, i) => {
        const to = prefix(ip);
        return (
          `家${i + 1}　${from} ${from === to ? "＝" : "≠"} ${to}\n` +
          (from === to
            ? "同じネットワークなのでルーター不要。"
            : "別のネットワークなのでルーターが必要。")
        );
      })
      .join("\n")
  );
}
