"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import { Activity, ArrowRight, Clock, Inbox, Package, Shield, TriangleAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { AS_OF } from "@/lib/types";
import type { PhysicalCondition, AssetCategory } from "@/lib/types";
import { byKey, finance, overview, warrantyActive, warrantyByYear, openOrders } from "@/lib/selectors";
import { attentionQueue, type AttentionItem } from "@/lib/dashboard-metrics";
import { longDate, monthDay, php, phpShort } from "@/lib/format";
import { useExport } from "@/lib/use-export";
import type { ExportFormat } from "@/lib/export";
import { PageTitle } from "@/components/shell/topbar";
import { Button, CATEGORY_ICON, CountUp } from "@/components/ui/primitives";
import { ExportButton } from "@/components/ui/table";
import { T } from "@/components/ui/motion";
import { BarRows, Columns, Donut, Stacked } from "./charts";
import { ATTENTION, DashCard, HEALTH_COLOR, useAgencyRows, type View } from "./shared";
import { AgencyDrill, AttentionDrill, HealthDrill, WarrantyDrill } from "./drilldowns";

const VIEWS: View[] = ["split", "health", "attention", "warranty"];


export function Dashboard() {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("view") as View | null;
  const view = raw && VIEWS.includes(raw) ? raw : null;
  const go = (v: View | null) => router.push(v ? `/?view=${v}` : "/", { scroll: false });

  return (
    <LayoutGroup>
      <AnimatePresence mode="popLayout" initial={false}>
        {view ? (
          <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
            {view === "split" && <AgencyDrill onClose={() => go(null)} />}
            {view === "health" && <HealthDrill onClose={() => go(null)} />}
            {view === "attention" && <AttentionDrill onClose={() => go(null)} />}
            {view === "warranty" && <WarrantyDrill onClose={() => go(null)} />}
          </motion.div>
        ) : (
          <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
            <Grid onOpen={go} />
          </motion.div>
        )}
      </AnimatePresence>
    </LayoutGroup>
  );
}

/* ── Grid ─────────────────────────────────────────────────────── */
const ATTENTION_ICON: Record<AttentionItem["key"], typeof Clock> = {
  overdue: Clock,
  reported: Inbox,
  damaged: TriangleAlert,
  warranty: Shield,
};

const ATTENTION_TONE: Record<AttentionItem["tone"], string> = {
  bad: "bg-bad-soft text-bad-text",
  warn: "bg-warn-soft text-warn-text",
  brand: "bg-brand-50 text-brand-700",
};

function Grid({ onOpen }: { onOpen: (v: View) => void }) {
  const { state } = useStore();
  const o = overview(state);
  const queue = attentionQueue(state);
  const fin = finance(state.assets);
  const covered = state.assets.filter(warrantyActive).length;
  const { rows: agencyRows } = useAgencyRows();
  const router = useRouter();
  const doExport = useExport();

  const exportSummary = (fmt: ExportFormat) =>
    doExport(
      "dashboard-summary",
      ["Metric", "Value", "Detail"],
      [
        ["Total assets", state.assets.length, `Across ${agencyRows.length} agencies`],
        ["Net book value", php(Math.round(fin.book)), `of ${php(o.total)} acquisition cost`],
        ["Open work orders", o.needsTriage, `${o.reported} to triage, ${o.inRepair} in repair`],
        ["Under warranty", covered, `of ${state.assets.length} assets`],
        ...queue.map((item) => [item.label, item.count, item.detail] as [string, number, string]),
      ],
      fmt,
    );

  return (
    <div>
      <PageTitle
        title="Dashboard"
        sub={`As of ${longDate(AS_OF)}`}
        right={
          <div className="flex items-center gap-2">
            <ExportButton record onPick={exportSummary} />
            <Button
              variant="primary"
              size="rec"
              className="h-9 px-3.5 rounded-lg text-[13px]"
              onClick={() => router.push("/assets?new=1")}
            >
              Add asset
            </Button>
          </div>
        }
      />

      <motion.section
        aria-label="Key figures"
        className="card-raised grid grid-cols-4 divide-x divide-line overflow-hidden"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={T.page}
      >
        <Link href="/assets" className="px-5 py-4 hover:bg-tint focus-ring focus-visible:-outline-offset-2 transition-colors duration-[120ms]">
          <p className="text-[13px] text-ink-2">Total assets</p>
          <p className="text-[28px] font-semibold tracking-[-0.01em] leading-tight tnum mt-1"><CountUp value={state.assets.length} /></p>
          <p className="text-[12px] text-ink-2 mt-0.5">Across {agencyRows.length} agencies</p>
        </Link>
        <Link href="/financial-reports" className="px-5 py-4 hover:bg-tint focus-ring focus-visible:-outline-offset-2 transition-colors duration-[120ms]">
          <p className="text-[13px] text-ink-2">Net book value</p>
          <p className="text-[28px] font-semibold tracking-[-0.01em] leading-tight tnum mt-1"><CountUp value={fin.book} format={phpShort} /></p>
          <p className="text-[12px] text-ink-2 mt-0.5">of {phpShort(o.total)} acquisition cost</p>
        </Link>
        <Link href="/maintenance" className="px-5 py-4 hover:bg-tint focus-ring focus-visible:-outline-offset-2 transition-colors duration-[120ms]">
          <p className="text-[13px] text-ink-2">Open work orders</p>
          <p className="text-[28px] font-semibold tracking-[-0.01em] leading-tight tnum mt-1"><CountUp value={o.needsTriage} /></p>
          <p className="text-[12px] text-ink-2 mt-0.5">{o.reported} to triage, {o.inRepair} in repair</p>
        </Link>
        <Link href="/?view=warranty" scroll={false} className="px-5 py-4 hover:bg-tint focus-ring focus-visible:-outline-offset-2 transition-colors duration-[120ms]">
          <p className="text-[13px] text-ink-2">Under warranty</p>
          <p className="text-[28px] font-semibold tracking-[-0.01em] leading-tight tnum mt-1"><CountUp value={covered} /></p>
          <p className="text-[12px] text-ink-2 mt-0.5">of {state.assets.length} assets</p>
        </Link>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...T.page, delay: 0.05 }}
        className="mt-4 mb-5 card-raised overflow-hidden"
      >
        <div className="px-5 h-12 flex items-center">
          <h2 className="text-[15px] font-semibold">Needs attention</h2>
        </div>
        <ul>
          {queue.length === 0 ? (
            <li className="px-5 h-[52px] border-t border-line flex items-center text-[14px] text-ink-2">
              Nothing needs attention
            </li>
          ) : (
            queue.map((item) => {
              const Icon = ATTENTION_ICON[item.key];
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    scroll={item.href.startsWith("/?") ? false : undefined}
                    className="group flex items-center gap-3 px-5 h-[52px] border-t border-line hover:bg-tint focus-ring focus-visible:-outline-offset-2 transition-colors duration-[120ms]"
                  >
                    <span className={cn("size-7 rounded-lg grid place-items-center shrink-0", ATTENTION_TONE[item.tone])}>
                      <Icon size={16} />
                    </span>
                    <span className="text-[14px] font-medium text-ink shrink-0">{item.label}</span>
                    <span className="text-[13px] text-ink-2 truncate">{item.detail}</span>
                    <span className="ml-auto text-[14px] font-semibold tnum">{item.count}</span>
                    <span className="w-[72px] text-right text-[13px] font-medium text-brand-700">{item.action}</span>
                    <ArrowRight size={14} className="text-brand-700 shrink-0 transition-transform duration-[120ms] group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </motion.section>

      <div className="grid grid-cols-2 gap-4">
        <AgencyCard onOpen={() => onOpen("split")} />
        <HealthCard onOpen={() => onOpen("health")} />
        <AttentionCard onOpen={() => onOpen("attention")} />
        <WarrantyCard onOpen={() => onOpen("warranty")} />
      </div>

      <AssetsByCategory />
    </div>
  );
}

/* ── Agency Inventory Split ───────────────────────────────────── */
function AgencyCard({ onOpen }: { onOpen: () => void }) {
  const { rows, total } = useAgencyRows();
  const router = useRouter();
  const top = rows.slice(0, 6), rest = rows.slice(6);
  const others = rest.reduce((s, [, n]) => s + n, 0);
  const bars = [
    ...top.map(([k, n]) => ({ key: k, label: k, value: n, onClick: () => router.push(`/assets?agency=${k}`) })),
    { key: "others", label: `Others (${rest.length})`, value: others, muted: true },
  ];
  return (
    <DashCard id="split" icon={Package} title="Agency Inventory Split" onToggle={onOpen} className="h-[350px]" delay={0.1}>
      <div className="px-5 pt-2">
        <div className="flex justify-between t-b2 text-ink-2 mb-2"><span>{total} assets across {rows.length} agencies</span><span>As of {monthDay(AS_OF)}, 2026</span></div>
        <BarRows rows={bars} max={Math.max(...bars.map((b) => b.value))} gap="gap-[5px]" labelW={76} dense />
        <p className="flex items-center gap-2 t-b3 text-ink-2 mt-3">
          <span className="size-2 rounded-full bg-brand-500" />DOST — home agency • Others: {rest.map(([k, n]) => `${k} ${n}`).join(", ")}
        </p>
      </div>
    </DashCard>
  );
}

/* ── Asset Health Status ──────────────────────────────────────── */
function HealthCard({ onOpen }: { onOpen: () => void }) {
  const { state } = useStore();
  const router = useRouter();
  const [hover, setHover] = useState<string | null>(null);
  const counts = byKey(state.assets, (a) => a.condition);
  const total = state.assets.length;
  const order: PhysicalCondition[] = ["Excellent", "Fair", "Poor"];
  const h = hover as PhysicalCondition | null;
  return (
    <DashCard id="health" icon={Activity} title="Asset Health Status" onToggle={onOpen} className="h-[350px]" delay={0.16}>
      <div className="flex items-center gap-6 px-5 pt-1">
        <Donut size={226} stroke={26} hover={hover} onHover={setHover}
          slices={order.map((k) => ({ key: k, label: k, value: counts[k] ?? 0, color: HEALTH_COLOR[k], onClick: () => router.push(`/assets?condition=${k}`) }))}
          center={
            <AnimatePresence mode="wait">
              <motion.div key={h ?? "all"} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={T.hover}>
                <p className="text-[40px] font-bold leading-none tnum">{h ? counts[h] ?? 0 : <CountUp value={total} />}</p>
                <p className="text-[18px] text-ink-2 mt-1">{h ? h.toLowerCase() : "assets"}</p>
              </motion.div>
            </AnimatePresence>
          } />
        <div className="flex-1">
          {order.map((k) => (
            <button key={k} onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)} onClick={() => router.push(`/assets?condition=${k}`)}
              className={cn("w-full grid grid-cols-[1fr_40px_52px] items-center h-[33px] rounded-md px-1 -mx-1 cursor-pointer transition-[opacity,background-color] duration-[120ms]", hover && hover !== k && "opacity-45", hover === k && "bg-tint")}>
              <span className="flex items-center gap-2.5 t-b2 text-left"><span className="size-2.5 rounded-full" style={{ background: HEALTH_COLOR[k] }} />{k}</span>
              <span className="t-b2 text-right tnum"><CountUp value={counts[k] ?? 0} /></span>
              <span className="t-b2 text-ink-2 text-right tnum">{(((counts[k] ?? 0) / total) * 100).toFixed(1).replace(".0", "")}%</span>
            </button>
          ))}
          <motion.button onClick={onOpen}
            className="mt-3 w-full text-left rounded-lg bg-bad-soft/45 px-3 py-2.5 t-b3 text-bad-text cursor-pointer">
            {Math.round(((counts.Poor ?? 0) / total) * 100) >= 50 ? "Half the portfolio is" : `${Math.round(((counts.Poor ?? 0) / total) * 100)}% of the portfolio is`} in poor condition — {counts.Poor ?? 0} assets flagged as Critical Needs.
          </motion.button>
        </div>
      </div>
    </DashCard>
  );
}

/* ── Attention Monitor ────────────────────────────────────────── */
function AttentionCard({ onOpen }: { onOpen: () => void }) {
  const { state } = useStore();
  const router = useRouter();
  const [hover, setHover] = useState<string | null>(null);
  const counts = byKey(state.assets, (a) => a.operational);
  const total = state.assets.length;
  const need = total - (counts["In Use"] ?? 0);
  const open = openOrders(state);
  const tri = open.filter((w) => w.stage === "reported").length, rep = open.length - tri;
  return (
    <DashCard id="attention" icon={TriangleAlert} title="Attention Monitor" onToggle={onOpen} className="h-[350px]" delay={0.22}>
      <div className="px-5">
        <p className="flex items-baseline gap-3"><span className="text-[32px] font-bold tnum"><CountUp value={need} /></span><span className="t-b2 text-ink-2">of {total} assets need attention</span></p>
        <div className="mt-2 mb-4"><Stacked hover={hover} onHover={setHover} parts={ATTENTION.map((a) => ({ key: a.key, value: counts[a.key] ?? 0, color: a.color }))} /></div>
        {ATTENTION.map((a) => (
          <button key={a.key} onMouseEnter={() => setHover(a.key)} onMouseLeave={() => setHover(null)} onClick={() => router.push(`/assets?status=${a.key}`)}
            className={cn("w-full grid grid-cols-[134px_1fr_40px_44px] items-center h-[29px] rounded-md px-1 -mx-1 cursor-pointer transition-[opacity,background-color] duration-[120ms]", hover && hover !== a.key && "opacity-45", hover === a.key && "bg-tint")}>
            <span className="flex items-center gap-2.5 t-b2s text-left"><span className="size-2.5 rounded-full" style={{ background: a.color }} />{a.key}</span>
            <span className="t-b3 text-ink-2 text-left">{a.key === "Maintenance" ? `Triage ${tri} • In repair ${rep}` : a.desc}</span>
            <span className="t-b2 text-right tnum"><CountUp value={counts[a.key] ?? 0} /></span>
            <span className="t-b3 text-ink-2 text-right tnum">{Math.round(((counts[a.key] ?? 0) / total) * 100)}%</span>
          </button>
        ))}
        <Link href="/maintenance" className="group inline-flex items-center gap-1.5 t-l1 text-brand-600 mt-3 hover:text-brand-700">
          View maintenance queue <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>
    </DashCard>
  );
}

/* ── Warranty Protection Coverage ─────────────────────────────── */
function WarrantyCard({ onOpen }: { onOpen: () => void }) {
  const { state } = useStore();
  const w = warrantyByYear(state.assets);
  return (
    <DashCard id="warranty" icon={Shield} title="Warranty Protection Coverage" onToggle={onOpen} className="h-[350px]" delay={0.28}>
      <div className="px-5">
        <div className="flex items-baseline gap-3"><span className="text-[32px] font-bold tnum"><CountUp value={w.covered} /></span><span className="t-b2 text-ink-2">of {state.assets.length} under warranty • {w.expired} expired</span><span className="ml-auto t-b3 text-ink-2">Expiring by year</span></div>
        <div className="mt-3"><Columns bars={w.bars} highlight={2026} height={150} showYears barW={40} /></div>
      </div>
    </DashCard>
  );
}



/* ── Assets by Category (Figma 4749:2075) ───────────────────────── */
function AssetsByCategory() {
  const { state } = useStore();
  const categories: AssetCategory[] = ["Hardware", "Software", "Vehicles", "Office", "Appliances", "Others"];

  const catCounts: Record<string, number> = {};
  const catTotals: Record<string, number> = {};
  for (const c of categories) {
    catCounts[c] = 0;
    catTotals[c] = 0;
  }
  for (const a of state.assets) {
    if (catCounts[a.category] !== undefined) {
      catCounts[a.category]++;
      catTotals[a.category] += a.cost;
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...T.page, delay: 0.32 }}
      className="mt-6 mb-5"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="t-h5">Assets by Category</h2>
          <p className="text-[13px] text-ink-2 mt-0.5">Asset valuation and inventory breakdown across categories</p>
        </div>
        <Link href="/assets" className="t-b2 text-brand-600 hover:text-brand-700 flex items-center gap-1 font-medium">
          View full registry <ArrowRight size={14} />
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {categories.map((cat) => {
          const I = CATEGORY_ICON[cat];
          const count = catCounts[cat] ?? 0;
          const total = catTotals[cat] ?? 0;
          return (
            <Link
              key={cat}
              href={`/assets?category=${cat}`}
              className="group card-flat p-5 hover:shadow-lift hover:border-brand-200 transition-all duration-[120ms] flex flex-col justify-between h-[154px] bg-white relative overflow-hidden"
            >
              <div className="flex items-start justify-between">
                <div className="size-11 rounded-xl bg-brand-50 text-brand-600 grid place-items-center group-hover:bg-brand-500 group-hover:text-white transition-colors">
                  <I size={22} strokeWidth={1.8} />
                </div>
                <span className="text-[12px] font-medium text-ink-3">
                  {count} {count === 1 ? "asset" : "assets"}
                </span>
              </div>
              <div>
                <p className="text-[20px] font-bold text-ink tnum tracking-[-0.01em]">
                  {php(total)}
                </p>
                <p className="text-[13px] text-ink-2 font-medium mt-0.5">{cat}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </motion.section>
  );
}