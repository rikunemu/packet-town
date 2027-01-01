import { setupFloor } from "./floor-ui";
import { homeRequest as job, startJob, evaluateJob } from "./request";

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
  const equipment = job.equipment.map((device, i) => {
    const button = document.createElement("button");
    button.textContent = device.name + " " + device.price + "G";
    button.onclick = () => {
      wiring.equipment = i;
      draw();
    };
    get("equipment").append(button);
    return button;
  });
  const endpoints = job.devices.map((name, i) => {
    const button = document.createElement("button");
    button.onclick = () => {
      wiring.connected[i] = !wiring.connected[i];
      draw();
    };
    get("endpoints").append(button);
    return button;
  });
  function draw() {
    const state = evaluateJob(wiring);
    equipment.forEach((button, i) =>
      button.setAttribute("aria-pressed", String(wiring.equipment === i)),
    );
    endpoints.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(wiring.connected[i]));
      button.textContent =
        job.devices[i] +
        "\n" +
        (wiring.connected[i] ? "ケーブルあり" : "＋ ケーブル");
    });
    get("junction").textContent =
      wiring.equipment === 0
        ? "直結・端末1台まで"
        : `スイッチ・端末用${state.capacity}ポート`;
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
