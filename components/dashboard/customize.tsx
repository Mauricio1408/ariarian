"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { useStore } from "@/lib/store";
import { useExport } from "@/lib/use-export";
import { useCanManage } from "@/lib/permissions";
import { php } from "@/lib/format";
import { finance, overview, warrantyActive } from "@/lib/selectors";
import { attentionQueue } from "@/lib/dashboard-metrics";
import { Button, Toggle } from "@/components/ui/primitives";
import { Popover } from "@/components/ui/overlay";
import { ExportButton } from "@/components/ui/table";

/** Dashboard cards in reading order: the left column, then the right. */
export const DASH_CARDS = [
  { id: "attention", label: "Needs attention", col: "left" },
  { id: "health", label: "Asset health", col: "left" },
  { id: "warranty", label: "Warranty coverage", col: "left" },
  { id: "agency", label: "Assets by agency", col: "left" },
  { id: "value", label: "Portfolio value", col: "right" },
  { id: "activity", label: "Recent activity", col: "right" },
  { id: "category", label: "Assets by category", col: "right" },
] as const;
export type DashCardId = (typeof DASH_CARDS)[number]["id"];

/** Portfolio-wide peso totals follow the Financial Reports limit: custodians don't see them. */
export function useSeesValuation() {
  return useStore().state.role === "admin";
}

/** Which cards are hidden. Saved with the demo settings, so it survives a reload and "Reset demo data" restores every card. */
export function useDashCards() {
  const { state, dispatch } = useStore();
  const valuation = useSeesValuation();
  const hidden = state.settings.dashboardHidden ?? [];
  const cards = DASH_CARDS.filter((c) => valuation || c.id !== "value");
  return {
    cards,
    isVisible: (id: DashCardId) => !hidden.includes(id),
    noneVisible: cards.every((c) => hidden.includes(c.id)),
    allVisible: cards.every((c) => !hidden.includes(c.id)),
    setVisible: (id: DashCardId, on: boolean) =>
      dispatch({ type: "settings", patch: { dashboardHidden: on ? hidden.filter((x) => x !== id) : [...hidden.filter((x) => x !== id), id] } }),
    showAll: () => dispatch({ type: "settings", patch: { dashboardHidden: [] } }),
  };
}

function CustomizeButton() {
  const [open, setOpen] = useState(false);
  const cards = useDashCards();
  // Drill-downs show one card, so there is nothing to customize there.
  if (useSearchParams().get("view")) return null;
  const popoverId = "dashboard-customize-popover";
  return (
    <div className="relative">
      <Button variant="record" size="rec" icon={LayoutGrid} aria-expanded={open} aria-haspopup="dialog" aria-controls={popoverId} onClick={() => setOpen((o) => !o)}>Customize</Button>
      <Popover id={popoverId} role="dialog" ariaLabel="Dashboard cards" open={open} onClose={() => setOpen(false)} className="w-[264px] p-1.5">
        <div role="group" aria-label="Dashboard cards">
          <div className="flex items-center h-8 px-2.5">
            <p className="text-[12px] font-medium text-ink-2">Cards on your dashboard</p>
            <button type="button" onClick={cards.showAll} disabled={cards.allVisible}
              className="ml-auto text-[12px] font-medium text-brand-700 rounded cursor-pointer hover:underline focus-ring disabled:text-ink-2 disabled:no-underline disabled:cursor-default">
              Show all
            </button>
          </div>
          {cards.cards.map((c) => {
            const toggleId = `dash-toggle-${c.id}`;
            return (
              <div key={c.id} className="flex items-center h-10 px-2.5 rounded-lg hover:bg-tint transition-colors duration-[120ms] text-[14px] text-ink">
                <label htmlFor={toggleId} className="flex-1 cursor-pointer select-none py-2">{c.label}</label>
                <span className="ml-auto flex"><Toggle id={toggleId} label={c.label} on={cards.isVisible(c.id)} onChange={(on) => cards.setVisible(c.id, on)} /></span>
              </div>
            );
          })}
        </div>
      </Popover>
    </div>
  );
}

/** Top bar actions: Export, Customize, Add asset. */
export function DashboardActions() {
  const { state } = useStore();
  const doExport = useExport();
  const manage = useCanManage();
  const o = overview(state);
  const total = state.assets.length;
  return (
    <>
      <ExportButton record onPick={(fmt) => {
        const agencies = new Set(state.assets.map((a) => a.agency)).size;
        doExport("dashboard-summary", ["Metric", "Value", "Detail"], [
          ["Total assets", total, `Across ${agencies} ${agencies === 1 ? "agency" : "agencies"}`],
          ["Net book value", php(Math.round(finance(state.assets).book)), `of ${php(o.total)} acquisition cost`],
          ["Open work orders", o.needsTriage, `${o.reported} to triage, ${o.inRepair} in repair`],
          ["Under warranty", state.assets.filter(warrantyActive).length, `of ${total} ${total === 1 ? "asset" : "assets"}`],
          ...attentionQueue(state).map((i): [string, number, string] => [i.label, i.count, i.detail]),
        ], fmt);
      }} />
      <Suspense><CustomizeButton /></Suspense>
      {manage && <Link href="/assets?new=1" className="inline-flex items-center h-9 px-3.5 rounded-lg bg-brand-action text-white text-[13px] font-medium whitespace-nowrap hover:bg-brand-action-hover transition-colors duration-[120ms] focus-ring">Add asset</Link>}
    </>
  );
}
