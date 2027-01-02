import { setupSettings } from "./settings";
import { setupFloor } from "./floor-ui";
import {
  homeRequest as job,
  startJob,
  evaluateJob,
  changeEquipment,
  connect,
  disconnect,
  peer,
  portLabel,
  switchPorts,
  terminals,
} from "./request";

export function setupEngineer() {
  setupFloor();
  const get = (id: string) => document.getElementById(id)!;
  const puzzle = get("puzzle");
  const mode = get("engineer");
  const puzzleButton = get("puzzleMode");
  const engineerButton = get("engineerMode") as HTMLButtonElement;
  function switchMode(active: boolean) {
    puzzle.hidden = active;
    mode.hidden = !active;
    get("help").hidden = active;
    engineerButton.setAttribute("aria-pressed", String(active));
    puzzleButton.setAttribute("aria-pressed", String(!active));
  }
  puzzleButton.onclick = () => switchMode(false);
  engineerButton.onclick = () => switchMode(true);
  get("site").textContent = job.site;
  get("jobTitle").textContent = job.title;
  get("purpose").textContent = job.purpose;
  get("constraint").textContent = job.constraint;
  let wiring = startJob();
  const settings = setupSettings(
    () => wiring,
    () => draw(),
  );
  const equipment = job.equipment.map((device, i) => {
    const button = document.createElement("button");
    button.textContent = device.name + " " + device.price + "G";
    button.onclick = () => {
      if (!changeEquipment(wiring, i)) {
        get("portHint").textContent =
          "交換後に使えなくなるポートのケーブルを先に抜いてください。";
        return;
      }
      draw();
    };
    get("equipment").append(button);
    return button;
  });
  let selected: string | null = null;
  function pick(port: string) {
    if (selected === port) selected = null;
    else if (selected === null) selected = port;
    else {
      const error = connect(wiring, selected, port);
      if (error) {
        get("portHint").textContent = error;
        return;
      }
      draw();
      return;
    }
    showSelection();
  }
  function showSelection() {
    get("network")
      .querySelectorAll<HTMLButtonElement>("[data-port]")
      .forEach((button) => {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.port === selected),
        );
      });
    get("portHint").textContent = selected
      ? portLabel(selected) + " → 相手を選択。同じ端子で解除。"
      : "空き端子を選んでください。";
  }
  function portButton(port: string) {
    const button = document.createElement("button");
    const other = peer(wiring, port);
    button.dataset.port = port;
    button.disabled = !!other;
    button.textContent = portLabel(port);
    const info = document.createElement("span");
    info.textContent = other ? "接続済" : "空き";
    button.append(info);
    button.onclick = () => pick(port);
    return button;
  }
  function draw() {
    settings.clearRoute();
    selected = null;
    const state = evaluateJob(wiring);
    equipment.forEach((button, i) =>
      button.setAttribute("aria-pressed", String(wiring.equipment === i)),
    );
    get("ports").replaceChildren(...terminals.map(portButton));
    get("junction").hidden = !wiring.equipment;
    get("swPorts").replaceChildren(
      ...switchPorts(wiring.equipment).map(portButton),
    );
    showSelection();
    get("cables").replaceChildren(
      ...wiring.cables.map(([a, b]) => {
        const row = document.createElement("div");
        row.className = "bar";
        const label = portLabel(a) + " ↔ " + portLabel(b);
        const remove = document.createElement("button");
        remove.textContent = "抜線";
        remove.setAttribute("aria-label", label + " を抜線");
        remove.onclick = () => {
          disconnect(wiring, a);
          draw();
        };
        row.append(label, remove);
        return row;
      }),
    );
    get("bill").textContent =
      `機器 ${job.equipment[wiring.equipment].price}G ＋ ケーブル ${state.cables}本 × 1G ＝ ${state.cost}G`;
    get("report").replaceChildren();
    get("retry").hidden = true;
  }
  get("startJob").onclick = () => {
    get("startJob").hidden = true;
    get("workbench").hidden = false;
    draw();
    equipment[0].focus();
  };
  get("testJob").onclick = () => {
    if (!settings.ready()) return;
    const state = evaluateJob(wiring);
    const report = get("report");
    const heading = document.createElement("b");
    heading.textContent = state.success ? "依頼達成！" : "未達の条件があります";
    report.replaceChildren(heading);
    for (const result of state.results) {
      const row = document.createElement("div");
      row.textContent = (result.ok ? "✓ " : "× ") + result.text;
      row.className = result.ok ? "passed" : "failed";
      report.append(row);
    }
    get("retry").hidden = false;
    report.scrollIntoView({ block: "nearest" });
  };
  get("retry").onclick = () => {
    wiring = startJob();
    settings.reset();
    draw();
    equipment[0].focus();
  };
  return {
    active: () => !mode.hidden,
    lock: (busy: boolean) => {
      engineerButton.disabled = busy;
    },
  };
}
