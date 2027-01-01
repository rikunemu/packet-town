import {
  devices,
  rooms,
  targets,
  initialRooms,
  relocate,
  locationName,
} from "./floor-plan";

export function setupFloor() {
  const get = (id: string) => document.getElementById(id)!;
  let positions = initialRooms();
  let selected = 0;
  const containers = rooms.map((room, i) => {
    const zone = document.createElement("div");
    zone.className = "room";
    const label = document.createElement("b");
    label.textContent = room.name;
    const contents = document.createElement("div");
    contents.className = "roomDevices";
    zone.append(label, contents);
    get(room.building === "母屋" ? "house" : "annex").append(zone);
    const move = document.createElement("button");
    move.textContent = room.name;
    move.setAttribute("aria-label", locationName(i) + "に移動");
    move.onclick = () => {
      positions = relocate(positions, selected, i);
      draw();
      buttons[selected].focus({ preventScroll: true });
    };
    get("destinations").append(move);
    return { contents, move };
  });
  const buttons = devices.map((device, i) => {
    const button = document.createElement("button");
    button.dataset.device = String(i);
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 20 16");
    icon.setAttribute("aria-hidden", "true");
    const symbol = document.createElementNS(icon.namespaceURI, "use");
    symbol.setAttribute("href", "#icon-" + device.icon);
    icon.append(symbol);
    button.append(icon, device.name);
    button.onclick = () => {
      selected = i;
      draw();
    };
    return button;
  });
  function draw() {
    const device = devices[selected];
    containers.forEach(({ move }, i) => {
      move.disabled = positions[selected] === i;
    });
    buttons.forEach((button, i) => {
      const parent = containers[positions[i]].contents;
      if (button.parentElement !== parent) parent.append(button);
      button.setAttribute("aria-pressed", String(selected === i));
      button.setAttribute(
        "aria-label",
        devices[i].name + " " + locationName(positions[i]),
      );
    });
    get("deviceName").textContent = device.name + "（" + device.type + "）";
    get("deviceLocation").textContent =
      "設置場所　" + locationName(positions[selected]);
    get("role").textContent = targets.includes(selected)
      ? "依頼の接続対象"
      : device.icon === "router"
        ? "接続元・使用できるLAN端子は1つ"
        : "予備機・依頼の対象外";
  }
  draw();
}
