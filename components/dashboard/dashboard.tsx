"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useId, useState } from "react";
import { ArrowRight, ChevronsUpDown, Clock, Inbox, Shield, TriangleAlert } from "lucide-react";
import { useLookups, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { PhysicalCondition } from "@/lib/types";
import { byKey, finance, openOrders, overview, valueSeries, warrantyByYear } from "@/lib/selectors";
import { attentionQueue, categoryRows, recentActivity, type ActivityFilter, type AttentionItem } from "@/lib/dashboard-metrics";
import { php, phpShort, shortDate } from "@/lib/format";
import { Button, CATEGORY_ICON, CountUp, Thumb } from "@/components/ui/primitives";
import { OptionPopup } from "@/components/ui/popups";
import { EASE, T } from "@/components/ui/motion";
import { BarRows, Columns, Donut, LineChart, Stacked } from "./charts";
import { useDashCards, useSeesValuation, type DashCardId } from "./customize";
import { KpiCards } from "./kpi-cards";
import { ATTENTION, DashCard, HEALTH_COLOR, useAgencyRows, type View } from "./shared";
import { AgencyDrill, AttentionDrill, HealthDrill, WarrantyDrill } from "./drilldowns";

const VIEWS: View[] = ["split", "health", "attention", "warranty"];

export function Dashboard() {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("view") as View | null;
  const view = raw && VIEWS.includes(raw) ? raw : null;
  const go = (v: View | null) => router.push(v ? `/?view=${v}` : "/", { scroll: false });
  // Lives here, not in the card, so closing the Status drill-down comes back to Status and morphs into it.
  const [healthTab, setHealthTab] = useState<HealthTab>("condition");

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
            <KpiCards />
            <Grid onOpen={go} healthTab={healthTab} onHealthTab={setHealthTab} />
          </motion.div>
        )}
      </AnimatePresence>
    </LayoutGroup>
  );
}

/* ── Shared card chrome ───────────────────────────────────────── */
function CardFooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between px-5 h-11 border-t border-line text-[13px] font-medium text-brand-700 hover:bg-tint rounded-b-[11px] transition-colors duration-[120ms] focus-ring focus-visible:-outline-offset-2"
    >
      <span>{children}</span>
      <ArrowRight size={14} className="shrink-0 transition-transform duration-[120ms] group-hover:translate-x-0.5" />
    </Link>
  );
}

function CardMenu<T extends string>({ value, options, onPick, label, width = 140 }: {
  value: T; options: readonly T[]; onPick: (v: T) => void; label: string; width?: number;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-label={`${label}: ${value}`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-line bg-white shadow-raised text-[13px] font-medium text-ink hover:bg-tint transition-colors duration-[120ms] cursor-pointer whitespace-nowrap focus-ring"
      >
        <span>{value}</span>
        <ChevronsUpDown size={14} strokeWidth={1.75} className="text-ink-2" />
      </button>
      <OptionPopup id={listId} open={open} onClose={() => setOpen(false)} options={options} value={value} onPick={onPick} align="right" width={width} label={label} />
    </div>
  );
}

/* ── Grid ─────────────────────────────────────────────────────── */
type HealthTab = "condition" | "status";

function Grid({ onOpen, healthTab, onHealthTab }: { onOpen: (v: View) => void; healthTab: HealthTab; onHealthTab: (t: HealthTab) => void }) {
  const cards = useDashCards();
  if (cards.noneVisible) {
    return (
      <section className="card-raised px-6 py-12 flex flex-col items-center text-center">
        <h2 className="text-[16px] font-semibold text-ink">All cards are hidden</h2>
        <p className="text-[14px] text-ink-2 mt-1">Turn cards back on in Customize.</p>
        <Button variant="primary" size="rec" className="mt-4" onClick={cards.showAll}>
          Show all cards
        </Button>
      </section>
    );
  }

  const left = cards.cards.filter((c) => c.col === "left" && cards.isVisible(c.id));
  const right = cards.cards.filter((c) => c.col === "right" && cards.isVisible(c.id));
  const both = left.length > 0 && right.length > 0;

  const renderCard = (id: DashCardId) => {
    switch (id) {
      case "attention": return <NeedsAttentionCard key={id} />;
      case "health": return <HealthCard key={id} onOpen={onOpen} tab={healthTab} setTab={onHealthTab} />;
      case "category": return <CategoryCard key={id} />;
      case "agency": return <AgencyCard key={id} onOpen={() => onOpen("split")} />;
      case "value": return <ValueCard key={id} />;
      case "activity": return <ActivityCard key={id} />;
      case "warranty": return <WarrantyCard key={id} onOpen={() => onOpen("warranty")} />;
    }
  };

  return (
    <div className={cn("grid grid-cols-1 gap-4 items-start", both && "min-[1200px]:grid-cols-2")}>
      {left.length > 0 && <div className="flex flex-col gap-4 min-w-0">{left.map((c) => renderCard(c.id))}</div>}
      {right.length > 0 && <div className="flex flex-col gap-4 min-w-0">{right.map((c) => renderCard(c.id))}</div>}
    </div>
  );
}

/* ── Needs attention ──────────────────────────────────────────── */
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

function NeedsAttentionCard() {
  const { state } = useStore();
  const o = overview(state);
  const valuation = useSeesValuation();
  const queue = attentionQueue(state).map((i) => i.key === "damaged" && !valuation ? { ...i, detail: "Needs a work order" } : i);
  return (
    <DashCard id={null} title="Needs attention" meta={`${o.needsTriage} open ${o.needsTriage === 1 ? "work order" : "work orders"}`}>
      <ul className="@container divide-y divide-line">
        {queue.length === 0 ? (
          <li className="px-5 h-[52px] flex items-center text-[14px] text-ink-2">Nothing needs attention</li>
        ) : (
          queue.map((item) => {
            const Icon = ATTENTION_ICON[item.key];
            return (
              <li key={item.key} className="group/row">
                <Link
                  href={item.href}
                  scroll={item.href.startsWith("/?") ? false : undefined}
                  className="group flex items-center gap-3 px-5 h-[52px] max-sm:h-[62px] hover:bg-tint group-last/row:rounded-b-[11px] focus-ring focus-visible:-outline-offset-2 transition-colors duration-[120ms]"
                >
                  <span className={cn("size-7 rounded-lg grid place-items-center shrink-0", ATTENTION_TONE[item.tone])}>
                    <Icon size={16} />
                  </span>
                  <span className="contents max-sm:flex max-sm:flex-col max-sm:min-w-0">
                    <span className="text-[14px] font-medium text-ink whitespace-nowrap shrink-0">{item.label}</span>
                    <span className="text-[13px] text-ink-2 truncate min-w-0">{item.detail}</span>
                  </span>
                  <span className="ml-auto text-[14px] font-semibold text-ink tnum shrink-0">{item.count}</span>
                  <span className="hidden @[480px]:inline text-[13px] font-medium text-brand-700 shrink-0">{item.action}</span>
                  <ArrowRight size={14} className="text-brand-700 shrink-0 transition-transform duration-[120ms] group-hover:translate-x-0.5" />
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </DashCard>
  );
}

/* ── Asset health (Condition | Status) ────────────────────────── */
function HealthCard({ onOpen, tab, setTab }: { onOpen: (v: View) => void; tab: HealthTab; setTab: (t: HealthTab) => void }) {
  const { state } = useStore();
  const router = useRouter();
  const [condHover, setCondHover] = useState<string | null>(null);
  const [statusHover, setStatusHover] = useState<string | null>(null);

  const total = state.assets.length;
  const denom = total || 1;
  const condCounts = byKey(state.assets, (a) => a.condition);
  const opCounts = byKey(state.assets, (a) => a.operational);
  const order: PhysicalCondition[] = ["Excellent", "Fair", "Poor"];
  const h = condHover as PhysicalCondition | null;
  const poorCount = condCounts.Poor ?? 0;
  const poorPct = Math.round((poorCount / denom) * 100);

  const need = total - (opCounts["In Use"] ?? 0);
  const open = openOrders(state);
  const tri = open.filter((w) => w.stage === "reported").length;
  const rep = open.length - tri;

  const target: View = tab === "condition" ? "health" : "attention";

  return (
    <DashCard
      id={target}
      title="Asset health"
      expandLabel={tab === "condition" ? "Asset health" : "Attention monitor"}
      onToggle={() => onOpen(target)}
      delay={0.06}
      control={
        <div className="seg" role="group" aria-label="Asset health view">
          {(["condition", "status"] as const).map((k) => {
            const on = tab === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                data-on={on ? "true" : undefined}
                onClick={() => setTab(k)}
                className="seg-item cursor-pointer focus-ring transition-colors duration-[120ms]"
              >
                {k === "condition" ? "Condition" : "Status"}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="px-5 py-5 min-h-[268px] flex flex-col justify-between">
        {tab === "condition" ? (
          <>
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <Donut
                size={180}
                stroke={22}
                hover={condHover}
                onHover={setCondHover}
                slices={order.map((k) => ({
                  key: k,
                  label: k,
                  value: condCounts[k] ?? 0,
                  color: HEALTH_COLOR[k],
                  onClick: () => router.push(`/assets?condition=${k}`),
                }))}
                center={
                  <AnimatePresence mode="wait">
                    <motion.div key={h ?? "all"} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={T.hover}>
                      <p className="text-[32px] font-bold leading-none tnum">{h ? condCounts[h] ?? 0 : <CountUp value={total} />}</p>
                      <p className="text-[14px] text-ink-2 mt-1">{h ? h.toLowerCase() : total === 1 ? "asset" : "assets"}</p>
                    </motion.div>
                  </AnimatePresence>
                }
              />
              <div className="w-full sm:flex-1 min-w-0">
                {order.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onMouseEnter={() => setCondHover(k)}
                    onMouseLeave={() => setCondHover(null)}
                    onClick={() => router.push(`/assets?condition=${k}`)}
                    className={cn(
                      "w-full grid grid-cols-[1fr_36px_48px] items-center h-9 rounded-md px-1.5 -mx-1.5 cursor-pointer focus-ring transition-[opacity,background-color] duration-[120ms]",
                      condHover && condHover !== k && "opacity-45",
                      condHover === k && "bg-tint",
                    )}
                  >
                    <span className="flex items-center gap-2.5 t-b2 text-left text-ink">
                      <span className="size-2.5 rounded-full shrink-0" style={{ background: HEALTH_COLOR[k] }} />
                      {k}
                    </span>
                    <span className="t-b2 text-right tnum text-ink"><CountUp value={condCounts[k] ?? 0} /></span>
                    <span className="t-b2 text-ink-2 text-right tnum">{(((condCounts[k] ?? 0) / denom) * 100).toFixed(1).replace(".0", "")}%</span>
                  </button>
                ))}
              </div>
            </div>
            {poorCount > 0 && (
              <button
                type="button"
                onClick={() => onOpen("health")}
                className="mt-4 w-full text-left rounded-lg bg-bad-soft/45 px-3 py-2.5 t-b3 text-bad-text hover:bg-bad-soft/70 transition-colors duration-[120ms] cursor-pointer focus-ring"
              >
                {poorPct === 50 ? "Half the portfolio is" : `${poorPct}% of the portfolio is`} in poor condition: {poorCount} {poorCount === 1 ? "asset" : "assets"} flagged as critical needs.
              </button>
            )}
          </>
        ) : (
          <>
            <div>
              <p className="flex items-baseline gap-2.5">
                <span className="text-[28px] font-bold leading-none tnum"><CountUp value={need} /></span>
                <span className="t-b2 text-ink-2">of {total} {total === 1 ? "asset needs" : "assets need"} attention</span>
              </p>
              <div className="mt-3 mb-4">
                <Stacked
                  hover={statusHover}
                  onHover={setStatusHover}
                  parts={ATTENTION.map((a) => ({ key: a.key, value: opCounts[a.key] ?? 0, color: a.color }))}
                />
              </div>
              {ATTENTION.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  onMouseEnter={() => setStatusHover(a.key)}
                  onMouseLeave={() => setStatusHover(null)}
                  onClick={() => router.push(`/assets?status=${a.key}`)}
                  className={cn(
                    "w-full grid grid-cols-[1fr_36px_42px] sm:grid-cols-[120px_1fr_36px_42px] items-center gap-2 h-[34px] rounded-md px-1.5 -mx-1.5 cursor-pointer focus-ring transition-[opacity,background-color] duration-[120ms]",
                    statusHover && statusHover !== a.key && "opacity-45",
                    statusHover === a.key && "bg-tint",
                  )}
                >
                  <span className="flex items-center gap-2 t-b2s text-left text-ink whitespace-nowrap">
                    <span className="size-2.5 rounded-full shrink-0" style={{ background: a.color }} />
                    {a.key}
                  </span>
                  <span className="t-b3 text-ink-2 text-left truncate min-w-0 max-sm:hidden">
                    {a.key === "Maintenance" ? `Triage ${tri}, in repair ${rep}` : a.desc}
                  </span>
                  <span className="t-b2 text-right tnum text-ink"><CountUp value={opCounts[a.key] ?? 0} /></span>
                  <span className="t-b3 text-ink-2 text-right tnum">{Math.round(((opCounts[a.key] ?? 0) / denom) * 100)}%</span>
                </button>
              ))}
            </div>
            <Link
              href="/maintenance"
              className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-700 hover:underline mt-3 w-fit rounded-sm focus-ring"
            >
              View maintenance queue
              <ArrowRight size={14} className="transition-transform duration-[120ms] group-hover:translate-x-0.5" />
            </Link>
          </>
        )}
      </div>
    </DashCard>
  );
}

/* ── Assets by category ───────────────────────────────────────── */
function CategoryCard() {
  const { state } = useStore();
  const o = overview(state);
  const valuation = useSeesValuation();
  const total = state.assets.length;
  // Without valuation access the bars rank by asset count instead of cost.
  const rows = valuation
    ? categoryRows(state.assets)
    : categoryRows(state.assets).map((r) => ({ ...r, share: r.count / total })).sort((x, y) => y.count - x.count);

  return (
    <DashCard id={null} title="Assets by category" meta={valuation ? `${phpShort(o.total)} acquisition cost` : `${total} ${total === 1 ? "asset" : "assets"}`} delay={0.1}>
      {rows.length === 0 ? (
        <p className="px-5 py-6 text-[14px] text-ink-2">No assets yet</p>
      ) : (
        <ul className="py-1.5">
          {rows.map((r, i) => {
            const Icon = CATEGORY_ICON[r.category];
            return (
              <li key={r.category} className="group/row">
                <Link
                  href={`/assets?category=${r.category}`}
                  className="flex items-center gap-3 px-5 py-2.5 hover:bg-tint group-last/row:rounded-b-[11px] transition-colors duration-[120ms] focus-ring focus-visible:-outline-offset-2"
                >
                  <span className="size-8 rounded-lg bg-tint text-ink-2 grid place-items-center shrink-0">
                    <Icon size={16} strokeWidth={1.75} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[14px] font-medium text-ink truncate">{r.category}</span>
                      <span className="text-[12px] text-ink-2 tnum whitespace-nowrap">{r.count} {r.count === 1 ? "asset" : "assets"}</span>
                      {valuation && <span className="ml-auto text-[14px] font-medium text-ink tnum whitespace-nowrap">{php(r.value)}</span>}
                    </div>
                    <div className="h-1.5 rounded-full bg-muted mt-1.5 overflow-hidden">
                      <motion.span
                        className={cn("block h-full rounded-full bg-brand-500", r.share > 0 && "min-w-[4px]")}
                        initial={{ width: 0 }}
                        animate={{ width: `${r.share * 100}%` }}
                        transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.04 }}
                      />
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DashCard>
  );
}

/* ── Assets by agency ─────────────────────────────────────────── */
function AgencyCard({ onOpen }: { onOpen: () => void }) {
  const { rows, total } = useAgencyRows();
  const router = useRouter();
  const top = rows.slice(0, 6);
  const rest = rows.slice(6);
  const others = rest.reduce((s, [, n]) => s + n, 0);
  const bars = [
    ...top.map(([k, n]) => ({ key: k, label: k, value: n, onClick: () => router.push(`/assets?agency=${k}`) })),
    ...(rest.length > 0 ? [{ key: "others", label: `Others (${rest.length})`, value: others, muted: true }] : []),
  ];

  return (
    <DashCard
      id="split"
      title="Assets by agency"
      meta={`${total} ${total === 1 ? "asset" : "assets"}, ${rows.length} ${rows.length === 1 ? "agency" : "agencies"}`}
      onToggle={onOpen}
      delay={0.14}
    >
      <div className="px-5 py-4">
        <BarRows rows={bars} max={Math.max(1, ...bars.map((b) => b.value))} gap="gap-[6px]" labelW={76} dense />
        {rest.length > 0 && (
          <p className="flex items-center gap-2 t-b3 text-ink-2 mt-3">
            <span className="size-2 rounded-full bg-brand-500 shrink-0" />
            <span className="truncate min-w-0">DOST is the home agency. Others: {rest.map(([k, n]) => `${k} ${n}`).join(", ")}</span>
          </p>
        )}
      </div>
    </DashCard>
  );
}

/* ── Portfolio value ──────────────────────────────────────────── */
const VALUE_RANGES = ["3 years", "5 years", "All years"] as const;
type ValueRange = (typeof VALUE_RANGES)[number];

function ValueCard() {
  const { state } = useStore();
  const [range, setRange] = useState<ValueRange>("5 years");
  const fin = finance(state.assets);
  const years = range === "3 years"
    ? [2023, 2024, 2025, 2026]
    : range === "5 years"
      ? [2021, 2022, 2023, 2024, 2025, 2026]
      : [2016, 2018, 2020, 2022, 2024, 2026];
  const series = valueSeries(state.assets, years);

  return (
    <DashCard
      id={null}
      title="Portfolio value"
      meta={`${phpShort(fin.book)} net book value`}
      control={<CardMenu value={range} options={VALUE_RANGES} onPick={setRange} label="Time range" width={140} />}
      delay={0.04}
    >
      <div className="px-5 pt-4 pb-3">
        <div className="flex gap-5 t-b3 text-ink-2 mb-3">
          <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-brand-700" />Acquisition cost</span>
          <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-good-text" />Net book value</span>
        </div>
        <LineChart
          key={range}
          years={years}
          width={520}
          height={210}
          format={phpShort}
          colors={["var(--color-brand-700)", "var(--color-good-text)"]}
          area
          series={[
            { key: "cost", label: "Acquisition", values: series.map((s) => s.cost) },
            { key: "book", label: "Book value", values: series.map((s) => s.book) },
          ]}
        />
      </div>
      <CardFooterLink href="/financial-reports">View financial reports</CardFooterLink>
    </DashCard>
  );
}

/* ── Recent activity ──────────────────────────────────────────── */
const ACTIVITY_OPTIONS = ["All activity", "Registered", "Repairs"] as const;
type ActivityOption = (typeof ACTIVITY_OPTIONS)[number];
const ACTIVITY_KIND: Record<ActivityOption, ActivityFilter> = {
  "All activity": "all",
  Registered: "registered",
  Repairs: "repairs",
};

function ActivityCard() {
  const { state } = useStore();
  const { asset } = useLookups();
  const [filter, setFilter] = useState<ActivityOption>("All activity");
  const items = recentActivity(state, ACTIVITY_KIND[filter], 6);

  return (
    <DashCard
      id={null}
      title="Recent activity"
      control={<CardMenu value={filter} options={ACTIVITY_OPTIONS} onPick={setFilter} label="Activity filter" width={148} />}
      delay={0.08}
    >
      {items.length === 0 ? (
        <p className="px-5 py-8 text-[14px] text-ink-2 text-center">No activity yet</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => {
            const a = asset.get(item.assetId);
            if (!a) return null;
            return (
              <li key={item.id}>
                <Link
                  href={`/assets?asset=${item.assetId}`}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-tint transition-colors duration-[120ms] focus-ring focus-visible:-outline-offset-2"
                >
                  <Thumb src={a.photo} category={a.category} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-ink truncate leading-tight">{a.name}</p>
                    <p className="text-[12.5px] text-ink-2 truncate mt-0.5">{item.text}</p>
                  </div>
                  <span className="text-[12px] text-ink-2 tnum whitespace-nowrap shrink-0">{shortDate(item.date)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <CardFooterLink href="/audit-log">View audit log</CardFooterLink>
    </DashCard>
  );
}

/* ── Warranty coverage ────────────────────────────────────────── */
function WarrantyCard({ onOpen }: { onOpen: () => void }) {
  const { state } = useStore();
  const w = warrantyByYear(state.assets);

  return (
    <DashCard
      id="warranty"
      title="Warranty coverage"
      meta={`${w.covered} of ${state.assets.length} covered`}
      onToggle={onOpen}
      delay={0.12}
    >
      <div className="px-5 pt-4 pb-5">
        <div className="flex items-center justify-between t-b3 text-ink-2 mb-4">
          <span>Expiring by year</span>
          <span className="tnum">{w.expired} expired</span>
        </div>
        <Columns bars={w.bars} highlight={2026} height={150} showYears barW={28} />
      </div>
    </DashCard>
  );
}
