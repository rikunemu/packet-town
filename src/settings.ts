import { devices } from "./floor-plan";
import { probe, remoteHost, validate } from "./network";
import type { Wiring } from "./request";

export function setupSettings(current: () => Wiring, changed: () => void) {
  const get = (id: string) => document.getElementById(id)!;
  const input = (id: string) => get(id) as HTMLInputElement;
  const ip = input("ip"),
    prefix = input("prefix"),
    gateway = input("gateway");
  const feedback = get("ipFeedback"),
    route = get("route");
  let source = 0;
  let dirty = false;
  const hosts = current().configs.map((_, i) => {
    const button = document.createElement("button");
    button.textContent = devices[i].name;
    button.onclick = () => {
      source = i;
      refresh();
    };
    get("hosts").append(button);
    return button;
  });
  function refresh() {
    dirty = false;
    const { configs } = current();
    const config = configs[source];
    hosts.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(source === i)),
    );
    ip.value = config.ip;
    prefix.value = String(config.prefix);
    gateway.value = config.gateway;
    feedback.textContent = "";
    route.textContent = "";
    const destinations = get("destIps");
    destinations.replaceChildren();
    function add(name: string, target: number | "remote") {
      const button = document.createElement("button");
      button.textContent = name;
      button.onclick = () => {
        if (!ready()) return;
        const w = current();
        const result = probe(w.cables, w.configs, source, target);
        route.className = result.ok ? "passed" : "failed";
        route.textContent = (result.ok ? "✓ " : "× ") + result.text;
      };
      destinations.append(button);
    }
    configs.forEach((c, i) => {
      if (i !== source) add(devices[i].name + " " + c.ip, i);
    });
    add("別回線 " + remoteHost, "remote");
  }
  function ready() {
    if (dirty) {
      (get("settings") as HTMLDetailsElement).open = true;
      feedback.textContent = "変更を適用してからテストしてください。";
      feedback.scrollIntoView({ block: "nearest" });
    }
    return !dirty;
  }
  get("ipForm").oninput = () => {
    dirty = true;
    feedback.textContent = "未適用です。端末を切り替えると変更は破棄されます。";
    route.textContent = "";
  };
  get("ipForm").onsubmit = (e) => {
    e.preventDefault();
    const config = {
      ip: ip.value.trim(),
      prefix: /^\d+$/.test(prefix.value.trim()) ? Number(prefix.value) : NaN,
      gateway: gateway.value.trim(),
    };
    const error = validate(config);
    if (error) {
      feedback.textContent = error;
      return;
    }
    current().configs[source] = config;
    refresh();
    changed();
    feedback.textContent = devices[source].name + "に適用しました。";
  };
  refresh();
  return {
    ready,
    clearRoute: () => {
      route.textContent = "";
    },
    reset: () => {
      source = 0;
      refresh();
    },
  };
}
