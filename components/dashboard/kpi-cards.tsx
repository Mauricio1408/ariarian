"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Box, Coins, ShieldCheck, Wrench, type LucideIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { finance, overview, warrantyActive } from "@/lib/selectors";
import { phpShort } from "@/lib/format";
import { CountUp } from "@/components/ui/primitives";
import { stagger } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { useSeesValuation } from "./customize";

interface Kpi { label: string; value: number; format?: (n: number) => string; detail: string; icon: LucideIcon; href: string }

/** The headline figures: four for the admin, three for custodians (no book value). Each card is one link, and the arrow is always visible so it reads as clickable before hover. */
export function KpiCards() {
  const { state } = useStore();
  const valuation = useSeesValuation();
  const o = overview(state);
  const total = state.assets.length;
  const agencies = new Set(state.assets.map((a) => a.agency)).size;
  const kpis: Kpi[] = [
    { label: "Total assets", value: total, detail: `Across ${agencies} ${agencies === 1 ? "agency" : "agencies"}`, icon: Box, href: "/assets" },
    ...(valuation ? [{ label: "Net book value", value: finance(state.assets).book, format: phpShort, detail: `of ${phpShort(o.total)} acquisition cost`, icon: Coins, href: "/financial-reports" }] : []),
    { label: "Open work orders", value: o.needsTriage, detail: `${o.reported} to triage, ${o.inRepair} in repair`, icon: Wrench, href: "/maintenance" },
    { label: "Under warranty", value: state.assets.filter(warrantyActive).length, detail: `of ${total} ${total === 1 ? "asset" : "assets"}`, icon: ShieldCheck, href: "/?view=warranty" },
  ];

  return (
    <section aria-label="Key figures" className={cn("grid gap-4 mb-4", "max-sm:gap-3", valuation ? "grid-cols-2 min-[1280px]:grid-cols-4" : "grid-cols-2 sm:grid-cols-3 max-sm:[&>:last-child]:col-span-2")}>
      {kpis.map(({ label, value, format, detail, icon: Icon, href }, i) => (
        <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0, 0.04)}>
          <Link href={href} scroll={href.startsWith("/?") ? false : undefined}
            className="group card-raised block h-full px-5 py-4 max-sm:px-4 hover:bg-tint transition-colors duration-[120ms] focus-ring">
            <span className="flex items-center gap-2.5">
              <span className="size-8 rounded-lg grid place-items-center shrink-0 bg-brand-50 text-brand-700"><Icon size={18} strokeWidth={1.75} aria-hidden /></span>
              <span className="text-[13px] text-ink-2 max-sm:leading-tight sm:truncate">{label}</span>
              <span className="ml-auto size-7 rounded-full grid max-sm:hidden place-items-center shrink-0 border border-line bg-white text-brand-700 transition-colors duration-[120ms] group-hover:bg-brand-action group-hover:border-brand-action group-hover:text-white">
                <ArrowRight size={14} aria-hidden />
              </span>
            </span>
            <span className="block text-[28px] font-semibold tracking-[-0.01em] leading-tight tnum mt-3 text-ink"><CountUp value={value} format={format} /></span>
            <span className="block text-[12px] text-ink-2 mt-0.5">{detail}</span>
          </Link>
        </motion.div>
      ))}
    </section>
  );
}
