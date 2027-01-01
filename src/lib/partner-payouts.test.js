import { expect, test } from "bun:test";
import { splitTotals, unpaidLines, readPartnerPages } from "./partner-payouts";

const line = (id, date, total, payout_id = null) => ({ id, date, total, qty: 1, payout_id });
const lines = [
  line("a", "2026-11-30", 20),
  line("b", "2026-12-01", 30),
  line("c", "2026-12-31", 45),
  line("d", "2027-01-01", 50),
  line("e", "2026-12-15", 15, "earlier-payment"),
];

test("marking chosen dates paid covers only unpaid sales inside From and To", () => {
  const chosen = unpaidLines(lines, "2026-12-01", "2026-12-31");
  expect(chosen.map((l) => l.id)).toEqual(["b", "c"]);
  expect(splitTotals(chosen)).toEqual({ sales: 75, ours: 30, theirs: 45, qty: 2 });
});

test("sales outside the chosen dates stay owed after that payment", () => {
  const paidIds = new Set(unpaidLines(lines, "2026-12-01", "2026-12-31").map((l) => l.id));
  const stillOwed = unpaidLines(lines.map((l) => (paidIds.has(l.id) ? { ...l, payout_id: "new" } : l)));
  expect(stillOwed.map((l) => l.id)).toEqual(["a", "d"]);
});


test("a period over 1000 lines retains every sale even when the service returns smaller pages", async () => {
  const source = Array.from({ length: 1105 }, (_, i) => line(String(i), "2026-12-15", 10));
  const loaded = await readPartnerPages(async (from, to) => ({ data: source.slice(from, Math.min(to + 1, from + 300)), error: null }));
  expect(splitTotals(unpaidLines(loaded, "2026-12-01", "2026-12-31"))).toEqual({ sales: 11050, ours: 4420, theirs: 6630, qty: 1105 });
});

test("failed sales reads cannot be treated as an empty payable balance", async () => {
  await expect(readPartnerPages(async () => ({ data: null, error: new Error("read failed") }))).rejects.toThrow("read failed");
});
