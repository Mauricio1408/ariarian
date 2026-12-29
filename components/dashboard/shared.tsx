"use client";

import { motion } from "motion/react";
import { useMemo } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { OperationalStatus, PhysicalCondition } from "@/lib/types";
import { byKey } from "@/lib/selectors";
import { EASE, T } from "@/components/ui/motion";

export type View = "split" | "health" | "attention" | "warranty";

export const HEALTH_COLOR: Record<PhysicalCondition, string> = { Excellent: "var(--color-sev-1)", Fair: "var(--color-sev-2)", Poor: "var(--color-sev-3)" };
export const ATTENTION: { key: OperationalStatus; color: string; desc: string }[] = [
  { key: "Damaged", color: "var(--color-bad-chart)", desc: "Report or dispose" },
  { key: "Maintenance", color: "var(--color-warn-solid)", desc: "" },
  { key: "Standby", color: "var(--color-brand-500)", desc: "Idle, reassignable" },
  { key: "In Use", color: "var(--color-good-solid)", desc: "Healthy" },
];

/* ── Card frame shared by grid + drill-down (layoutId morph) ──── */
export function DashCard({ id, title, meta, control, onToggle, expandLabel, expanded, children, className, delay = 0 }: {
  id: View | null;
  title: string;
  meta?: React.ReactNode;
  control?: React.ReactNode;
  onToggle?: () => void;
  expandLabel?: string;
  expanded?: boolean;
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.section
      layoutId={id ? `card-${id}` : undefined}
      transition={{ layout: { duration: 0.42, ease: EASE } }}
      initial={expanded ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ borderRadius: 12 }}
      className={cn("card-raised", expanded ? "overflow-hidden" : "relative focus-within:z-20", className)}
    >
      <motion.div
        layout={id ? "position" : undefined}
        className={cn(
          "flex items-center",
          expanded ? "gap-3 px-6 pt-6 pb-5 max-sm:px-5 max-sm:pt-5 dash-b mx-0" : "min-h-[56px] px-5 gap-2.5 border-b border-line",
        )}
      >
        <h2 className={expanded ? "t-h3 font-semibold text-ink sm:shrink-0 text-balance" : "text-[16px] font-semibold text-ink shrink-0 text-balance"}>{title}</h2>
        {meta && <span className="text-[14px] text-ink-2 truncate min-w-0 tnum">{meta}</span>}
        {(control || onToggle) && (
          <div className="ml-auto flex items-center gap-1.5 shrink-0">
            {control}
            {onToggle && (
              <motion.button
                type="button"
                onClick={onToggle}
                aria-label={expanded ? `Collapse ${expandLabel ?? title}` : `Expand ${expandLabel ?? title}`}
                whileTap={{ scale: 0.94 }}
                transition={T.hover}
                className="grid place-items-center size-8 rounded-md text-ink-2 hover:text-ink hover:bg-tint cursor-pointer focus-ring transition-colors duration-[120ms]"
              >
                {expanded ? <Minimize2 size={22} strokeWidth={1.6} /> : <Maximize2 size={16} strokeWidth={1.75} />}
              </motion.button>
            )}
          </div>
        )}
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...T.page, delay: expanded ? 0.18 : delay }}>
        {children}
      </motion.div>
    </motion.section>
  );
}

export function useAgencyRows() {
  const { state } = useStore();
  return useMemo(() => {
    const counts = byKey(state.assets, (a) => a.agency);
    const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return { rows, total: state.assets.length };
  }, [state.assets]);
}

