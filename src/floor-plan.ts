export const rooms = [
  { building: "母屋", name: "リビング" },
  { building: "母屋", name: "書斎" },
  { building: "離れ", name: "作業室" },
];
export const devices = [
  { name: "仕事用PC", type: "パソコン", icon: "pc", room: 1 },
  { name: "ゲーム機", type: "家庭用ゲーム機", icon: "pad", room: 0 },
  { name: "予備PC", type: "パソコン", icon: "pc", room: 2 },
  { name: "ルーター", type: "家庭用ルーター", icon: "router", room: 0 },
];
export const targets = [0, 1];
export const initialRooms = () => devices.map((d) => d.room);
export function relocate(positions: number[], device: number, room: number) {
  if (!devices[device] || !rooms[room]) return positions;
  return positions.map((r, i) => (i === device ? room : r));
}
export function locationName(room: number) {
  return rooms[room].building + "・" + rooms[room].name;
}
