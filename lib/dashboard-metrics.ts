import type { Asset, Dataset, PhysicalCondition } from "@/lib/types";
import { AS_OF } from "@/lib/types";
import { ageMonths, byKey, openOrders, overview, warrantyActive } from "@/lib/selectors";
import { phpShort } from "@/lib/format";

export type AttentionItem = {
  key: "overdue" | "reported" | "damaged" | "warranty";
  label: string;
  detail: string;
  count: number;
  action: string;
  href: string;
  tone: "bad" | "warn" | "brand";
};

/** Damaged assets nobody has opened a work order for. The dashboard count and the registry's `queue=undecided` list both use this. */
export function undecidedDamaged(d: Dataset): Asset[] {
  const open = new Set(openOrders(d).map((w) => w.assetId));
  return d.assets.filter((a) => a.operational === "Damaged" && !open.has(a.id));
}

export function attentionQueue(d: Dataset): AttentionItem[] {
  const ov = overview(d);
  const undecided = undecidedDamaged(d);
  const open = openOrders(d);
  const reportedThisWeek = open.filter((w) => w.stage === "reported" && w.reportedOn > "2026-03-07").length;
  const damagedNoOpenCost = undecided.reduce((s, a) => s + a.cost, 0);

  const items: AttentionItem[] = [
    {
      key: "overdue",
      label: "Overdue work orders",
      detail: "Past their promised date",
      count: ov.overdue,
      action: "Review",
      href: "/maintenance?queue=overdue",
      tone: "bad",
    },
    {
      key: "reported",
      label: "Awaiting triage",
      detail: `${reportedThisWeek} reported this week`,
      count: ov.reported,
      action: "Triage",
      href: "/maintenance?queue=reported",
      tone: "warn",
    },
    {
      key: "damaged",
      label: "Damaged, no open work order",
      detail: `${phpShort(damagedNoOpenCost)} in assets`,
      count: undecided.length,
      action: "Review",
      href: "/assets?queue=undecided",
      tone: "warn",
    },
    {
      key: "warranty",
      label: "Warranties lapsing in 2026",
      detail: "Renew or plan a replacement",
      count: ov.lapsingThisYear,
      action: "View",
      href: "/?view=warranty&year=2026",
      tone: "brand",
    },
  ];

  return items.filter((item) => item.count > 0);
}

export function attention(d: Dataset): {
  damaged: Asset[];
  atRisk: number;
  reportedThisQuarter: number;
  damagedSince: number;
  awaitingDecision: number;
} {
  const damaged = d.assets.filter((a) => a.operational === "Damaged");
  const damagedIds = new Set(damaged.map((a) => a.id));
  const atRisk = damaged.reduce((s, a) => s + a.cost, 0);
  const reportedThisQuarter = d.workOrders.filter(
    (w) => w.reportedOn >= "2026-01-01" && damagedIds.has(w.assetId),
  ).length;
  const recentWoAssetIds = new Set(
    d.workOrders.filter((w) => w.reportedOn >= "2026-02-14").map((w) => w.assetId),
  );
  const damagedSince = damaged.filter((a) => recentWoAssetIds.has(a.id)).length;
  const openAssetIds = new Set(openOrders(d).map((w) => w.assetId));
  const awaitingDecision = damaged.filter((a) => !openAssetIds.has(a.id)).length;
  return { damaged, atRisk, reportedThisQuarter, damagedSince, awaitingDecision };
}

export function healthCards(d: Dataset): Record<
  PhysicalCondition,
  {
    items: Asset[];
    actioned: number;
    stats: [string, number | string][];
    progressLabel: string;
  }
> {
  const open = openOrders(d);
  const openByAsset = new Map<string, (typeof open)[number]>();
  for (const w of open) {
    if (!openByAsset.has(w.assetId)) openByAsset.set(w.assetId, w);
  }

  const poorItems = d.assets.filter((a) => a.condition === "Poor");
  const queued = poorItems.filter((a) => openByAsset.get(a.id)?.stage === "reported").length;
  const inRepair = poorItems.filter((a) => openByAsset.get(a.id)?.stage === "in_repair").length;
  const poorActioned = queued + inRepair;

  const fairItems = d.assets.filter((a) => a.condition === "Fair");
  const fairIds = new Set(fairItems.map((a) => a.id));
  const fairN = fairItems.length || 1;
  const fairAvgAge = fairItems.reduce((s, a) => s + ageMonths(a), 0) / fairN / 12;
  // Unique assets, not work orders: an asset serviced twice still counts once.
  const serviced = new Set(
    d.workOrders
      .filter((w) => w.stage === "resolved" && w.closedOn?.startsWith("2026") && fairIds.has(w.assetId))
      .map((w) => w.assetId),
  ).size;
  const fairOpen = open.filter((w) => fairIds.has(w.assetId));
  const fairOverdue = fairOpen.filter((w) => w.promisedOn !== null && w.promisedOn < AS_OF).length;

  const excItems = d.assets.filter((a) => a.condition === "Excellent");
  const excN = excItems.length || 1;
  const excAvgAge = excItems.reduce((s, a) => s + ageMonths(a), 0) / excN / 12;
  const audited = excItems.filter((a) => (a.lastAudit ?? "") >= "2026-01-01").length;

  return {
    Poor: {
      items: poorItems,
      actioned: poorActioned,
      stats: [
        ["Queued for triage", queued],
        ["In repair", inRepair],
        ["Not yet actioned", poorItems.length - poorActioned],
      ],
      progressLabel: `${poorActioned} of ${poorItems.length} actioned`,
    },
    Fair: {
      items: fairItems,
      actioned: serviced,
      stats: [
        ["Open work orders", fairOpen.length],
        ["Overdue", fairOverdue],
        ["Avg. asset age", `${fairAvgAge.toFixed(1)} yrs`],
      ],
      progressLabel: `${serviced} of ${fairItems.length} serviced this year`,
    },
    Excellent: {
      items: excItems,
      actioned: audited,
      stats: [
        ["Due for audit", excItems.length - audited],
        ["Under warranty", excItems.filter(warrantyActive).length],
        ["Avg. asset age", `${excAvgAge.toFixed(1)} yrs`],
      ],
      progressLabel: `${audited} of ${excItems.length} audited in 2026`,
    },
  };
}

export function transfersThisQuarter(d: Dataset): { count: number; byAgency: [string, number][] } {
  const assetById = new Map(d.assets.map((a) => [a.id, a]));
  const entries = d.audit.filter((e) => e.action === "Transferred" && e.date >= "2025-12-14");
  const withAsset = entries.filter((e) => assetById.has(e.assetId));
  const counts = byKey(withAsset, (e) => assetById.get(e.assetId)!.agency);
  const byAgency = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return { count: withAsset.length, byAgency };
}
