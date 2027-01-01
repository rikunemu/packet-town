import { it, expect } from "vitest";
import {
  initialRooms,
  locationName,
  relocate,
  devices,
} from "../src/floor-plan";
import { startJob, evaluateJob, connect } from "../src/request";
it("母屋の書斎と離れのPCを区別できる", () => {
  const initial = initialRooms();
  expect(locationName(initial[0])).toBe("母屋・書斎");
  expect(locationName(initial[2])).toBe("離れ・作業室");
  expect(devices[0].type).toBe(devices[2].type);
});
it("同室に移動しても端末の配線は変わらない", () => {
  const initial = initialRooms();
  const wiring = startJob();
  connect(wiring, "device0", "router");
  const moved = relocate(initial, 0, 0);
  expect(moved).toEqual([0, 0, 2, 0]);
  expect(initial[0]).toBe(1);
  expect(evaluateJob(wiring).results.map((r) => r.ok)).toEqual([
    true,
    false,
    true,
  ]);
});
