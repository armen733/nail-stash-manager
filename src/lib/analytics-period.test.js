import { expect, test } from "bun:test";
import { getLast60DaysStart } from "./analytics-period";

test("Last 60 days includes today and the preceding 59 days", () => {
  const now = new Date("2026-12-12T19:18:00.000Z");
  expect(getLast60DaysStart(now).toISOString()).toBe("2026-10-14T19:18:00.000Z");
});
