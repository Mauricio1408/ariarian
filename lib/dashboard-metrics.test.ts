import { describe, expect, it } from "vitest";
import { buildSeed } from "@/lib/seed";
import { overview } from "@/lib/selectors";
import { AS_OF } from "@/lib/types";
import { attention, attentionQueue, categoryRows, healthCards, recentActivity, transfersThisQuarter, undecidedDamaged } from "./dashboard-metrics";

describe("dashboard-metrics", () => {
  it("computes seed damaged count and value at risk", () => {
    const seed = buildSeed();
    const res = attention(seed);
    expect(res.damaged).toHaveLength(29);
    expect(res.atRisk).toBe(5_973_255);
  });

  it("recomputes attention when a damaged asset moves to Standby", () => {
    const seed = buildSeed();
    const before = attention(seed);
    const target = seed.assets.find((a) => a.operational === "Damaged")!;
    const next = {
      ...seed,
      assets: seed.assets.map((a) =>
        a.id === target.id ? { ...a, operational: "Standby" as const } : a,
      ),
    };
    const after = attention(next);
    expect(after.damaged).toHaveLength(28);
    expect(after.atRisk).toBeLessThan(before.atRisk);
    expect(after.atRisk).toBe(before.atRisk - target.cost);
  });

  it("keeps Poor actioned count bounded by Poor asset count", () => {
    const seed = buildSeed();
    const poor = healthCards(seed).Poor;
    expect(poor.actioned).toBeGreaterThanOrEqual(0);
    expect(poor.actioned).toBeLessThanOrEqual(poor.items.length);
  });

  it("keeps every card's actioned count bounded by its asset count", () => {
    const cards = healthCards(buildSeed());
    for (const c of Object.values(cards)) {
      expect(c.actioned).toBeLessThanOrEqual(c.items.length);
    }
  });

  it("computes Fair Overdue from open work orders on Fair assets past promisedOn", () => {
    const seed = buildSeed();
    const fair = healthCards(seed).Fair;
    const fairIds = new Set(fair.items.map((a) => a.id));
    const expectedOverdue = seed.workOrders.filter(
      (w) =>
        w.stage !== "resolved" &&
        fairIds.has(w.assetId) &&
        w.promisedOn !== null &&
        w.promisedOn < AS_OF,
    ).length;
    const overdueStat = fair.stats.find(([label]) => label === "Overdue")?.[1];
    expect(overdueStat).toBe(expectedOverdue);
  });

  it("increments transfersThisQuarter when a recent Transferred audit entry is added", () => {
    const seed = buildSeed();
    const prev = transfersThisQuarter(seed);
    const asset = seed.assets[0];
    const next = {
      ...seed,
      audit: [
        {
          id: "AU-TEST-1",
          assetId: asset.id,
          action: "Transferred" as const,
          byId: seed.employees[0].id,
          date: "2026-03-14",
        },
        ...seed.audit,
      ],
    };
    const updated = transfersThisQuarter(next);
    expect(updated.count).toBe(prev.count + 1);
    expect(updated.byAgency.find(([code]) => code === asset.agency)?.[1]).toBe(
      (prev.byAgency.find(([code]) => code === asset.agency)?.[1] ?? 0) + 1,
    );
  });

  it("computes overview criticalSinceFeb from Poor assets with work orders since 2026-02-14", () => {
    const seed = buildSeed();
    const expected = seed.assets.filter(
      (a) =>
        a.condition === "Poor" &&
        seed.workOrders.some((w) => w.assetId === a.id && w.reportedOn >= "2026-02-14"),
    ).length;
    expect(overview(seed).criticalSinceFeb).toBe(expected);
  });

  it("returns attentionQueue counts 3, 12, 27, 14 in order for seed", () => {
    const queue = attentionQueue(buildSeed());
    expect(queue.map((item) => item.key)).toEqual(["overdue", "reported", "damaged", "warranty"]);
    expect(queue.map((item) => item.count)).toEqual([3, 12, 27, 14]);
  });

  it("omits overdue and reported items when all work orders are resolved", () => {
    const seed = buildSeed();
    const resolved = {
      ...seed,
      workOrders: seed.workOrders.map((w) => ({ ...w, stage: "resolved" as const })),
    };
    const keys = attentionQueue(resolved).map((item) => item.key);
    expect(keys).not.toContain("overdue");
    expect(keys).not.toContain("reported");
  });

  it("lists exactly the damaged assets without an open work order", () => {
    const seed = buildSeed();
    const list = undecidedDamaged(seed);
    const open = new Set(seed.workOrders.filter((w) => w.stage !== "resolved").map((w) => w.assetId));
    expect(list).toHaveLength(attentionQueue(seed).find((i) => i.key === "damaged")!.count);
    expect(list.every((a) => a.operational === "Damaged" && !open.has(a.id))).toBe(true);
  });

  it("computes categoryRows across all categories with exact seed totals", () => {
    const rows = categoryRows(buildSeed().assets);
    expect(rows.map((r) => r.category)).toContain("Essentials");
    expect(rows.reduce((s, r) => s + r.count, 0)).toBe(72);
    expect(rows.reduce((s, r) => s + r.value, 0)).toBe(14_948_500);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i - 1].value).toBeGreaterThanOrEqual(rows[i].value);
    }
    const hardwareOnly = categoryRows(buildSeed().assets.filter((a) => a.category === "Hardware"));
    expect(hardwareOnly).toHaveLength(1);
    expect(hardwareOnly[0].share).toBeCloseTo(1);
  });

  it("orders recentActivity newest first with stable id tie-break and caps at AS_OF", () => {
    const seed = buildSeed();
    const asset = seed.assets[0];
    const next = {
      ...seed,
      audit: [
        { id: "AU-FUTURE", assetId: asset.id, action: "Registered" as const, byId: seed.employees[0].id, date: "2026-03-15" },
        { id: "AU-TIE-B", assetId: asset.id, action: "Registered" as const, byId: seed.employees[0].id, date: AS_OF },
        { id: "AU-TIE-A", assetId: asset.id, action: "Registered" as const, byId: seed.employees[0].id, date: AS_OF },
        { id: "AU-MISSING", assetId: "DOST-GONE-9999", action: "Registered" as const, byId: seed.employees[0].id, date: AS_OF },
        ...seed.audit,
      ],
    };
    const items = recentActivity(next, "all", 10);
    expect(items.every((x) => x.date <= AS_OF)).toBe(true);
    expect(items.some((x) => x.id === "AU-FUTURE")).toBe(false);
    expect(items.some((x) => x.id === "AU-MISSING")).toBe(false);
    expect(items.slice(0, 2).map((x) => x.id)).toEqual(["AU-TIE-A", "AU-TIE-B"]);
    for (let i = 1; i < items.length; i++) {
      expect(items[i - 1].date >= items[i].date).toBe(true);
    }
  });

  it("filters recentActivity by kind", () => {
    const seed = buildSeed();
    const registered = recentActivity(seed, "registered", 6);
    expect(registered).toHaveLength(6);
    expect(registered.every((x) => x.kind === "registered")).toBe(true);

    const repairs = recentActivity(seed, "repairs", 6);
    expect(repairs).toHaveLength(6);
    expect(repairs.every((x) => x.kind === "reported" || x.kind === "resolved")).toBe(true);
  });

  it("de-duplicates Reported and Resolved audit entries covered by work orders", () => {
    const seed = buildSeed();
    const target = seed.assets[0];
    const wo = {
      id: "WO-DEDUP-1",
      assetId: target.id,
      problem: "Hardware Failure" as const,
      summary: "Screen blank",
      priority: "High" as const,
      technician: "R. Cruz",
      stage: "resolved" as const,
      reportedOn: "2026-03-13",
      reportedBy: seed.employees[0].id,
      promisedOn: AS_OF,
      closedOn: AS_OF,
      cost: 1200,
    };
    const next = {
      ...seed,
      workOrders: [wo, ...seed.workOrders],
      audit: [
        { id: "AU-DUP-REP", assetId: target.id, action: "Reported" as const, byId: seed.employees[0].id, date: "2026-03-13", note: "Screen blank" },
        { id: "AU-DUP-RES", assetId: target.id, action: "Resolved" as const, byId: seed.employees[0].id, date: AS_OF, note: "Return to Service" },
        { id: "AU-UNIQ-REP", assetId: target.id, action: "Reported" as const, byId: seed.employees[0].id, date: "2026-03-14", note: "Separate report" },
        ...seed.audit,
      ],
    };
    const items = recentActivity(next, "repairs", 20);
    expect(items.some((x) => x.id === "WO-DEDUP-1:reported")).toBe(true);
    expect(items.some((x) => x.id === "WO-DEDUP-1:resolved")).toBe(true);
    expect(items.some((x) => x.id === "AU-DUP-REP")).toBe(false);
    expect(items.some((x) => x.id === "AU-DUP-RES")).toBe(false);
    expect(items.some((x) => x.id === "AU-UNIQ-REP")).toBe(true);
  });
});
