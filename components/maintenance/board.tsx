"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ArrowRightLeft, Plus } from "lucide-react";
import { movesFor } from "@/lib/board-moves";
import { useLookups, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useMedia } from "@/lib/use-media";
import type { WorkOrder, WorkOrderStage } from "@/lib/types";
import { deadline, DATE_TIER_CLASS, monthDay, php } from "@/lib/format";
import { Avatar, IconButton, PriorityPill, Thumb } from "@/components/ui/primitives";
import { MenuItem, Popover } from "@/components/ui/overlay";
import { T } from "@/components/ui/motion";

const COLS: { stage: WorkOrderStage; title: string; sub: string; dot: string }[] = [
  { stage: "reported", title: "Reported", sub: "Awaiting triage decision", dot: "bg-bad-chart" },
  { stage: "in_repair", title: "In repair", sub: "Assigned to a technician or vendor", dot: "bg-warn-solid" },
  { stage: "resolved", title: "Resolved this month", sub: "Closed since Mar 1", dot: "bg-good-solid" },
];

const STAGE_TITLE = Object.fromEntries(COLS.map((c) => [c.stage, c.title])) as Record<WorkOrderStage, string>;

/** `readOnly` (custodians): cards open the asset record and cannot be moved or resolved. */
export function Board({ orders, onResolve, onNew, onOpen, readOnly }: { orders: WorkOrder[]; readOnly?: boolean; onResolve: (id: string) => void; onNew: () => void; onOpen: (id: string) => void }) {
  const { dispatch, toast } = useStore();
  const [over, setOver] = useState<WorkOrderStage | null>(null);
  const [refocus, setRefocus] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  const columnAt = (x: number, y: number) => {
    const vx = x - window.scrollX;
    const vy = y - window.scrollY;
    for (const c of COLS) {
      const r = refs.current[c.stage]?.getBoundingClientRect();
      if (r && vx >= r.left && vx <= r.right && vy >= r.top && vy <= r.bottom) return c.stage;
    }
    return null;
  };

  const drop = (wo: WorkOrder, to: WorkOrderStage | null) => {
    setOver(null); setDragging(null);
    if (!to || to === wo.stage) return;
    if (to === "resolved") { onResolve(wo.id); return; }
    if (wo.stage === "resolved") { toast({ title: "Resolved work orders are closed", body: "Open a new work order instead", tone: "bad" }); return; }
    dispatch({ type: "stage", woId: wo.id, stage: to });
    toast({ title: to === "in_repair" ? "Moved to In repair" : "Moved back to Reported", body: `${wo.summary} • audit entry recorded` });
  };

  const visible = (stage: WorkOrderStage) => {
    const list = orders.filter((w) => w.stage === stage && (stage !== "resolved" || (w.closedOn ?? "") >= "2026-03-01"))
      .sort((a, b) => stage === "resolved" ? (b.closedOn ?? "").localeCompare(a.closedOn ?? "") : 0);
    return { list, shown: expanded[stage] ? list : list.slice(0, stage === "resolved" ? 4 : 3) };
  };

  return (
    <LayoutGroup>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-6">
        {COLS.map((c) => {
          const { list, shown } = visible(c.stage);
          const isOver = Boolean(over === c.stage && dragging && orders.find((w) => w.id === dragging)?.stage !== c.stage);
          return (
            <div key={c.stage} ref={(el) => { refs.current[c.stage] = el; }}
              className={cn("relative rounded-[18px] -m-3 p-3 transition-[background-color,box-shadow] duration-200", isOver && "bg-brand-50 shadow-[inset_0_0_0_2px_var(--color-brand-300)]")}>
              <div className="flex items-center gap-2.5 px-3">
                <span className={cn("size-2.5 rounded-full", c.dot)} />
                <span className="text-[15px] font-medium">{c.title}</span>
                <motion.span key={list.length} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={T.spring} className="grid place-items-center min-w-[30px] h-6 rounded-full bg-white text-[12px] text-ink-2 tnum">{list.length}</motion.span>
                {c.stage === "reported" || (c.stage !== "resolved" && !readOnly) ? <button type="button" onClick={onNew} aria-label={`Add to ${c.title}`} className="ml-auto grid place-items-center size-7 rounded-md text-ink-2 hover:bg-white hover:text-ink cursor-pointer"><Plus size={16} /></button> : null}
              </div>
              <p className="t-b3 text-ink-2 px-3 mt-1 mb-2.5">{c.sub}</p>
              <div className="flex flex-col gap-2.5 min-h-[140px]">
                <AnimatePresence mode="popLayout" initial={false}>
                  {shown.map((w, i) => (
                    <Card key={w.id} wo={w} i={i} readOnly={readOnly} dragging={dragging === w.id}
                      onDragStart={() => setDragging(w.id)}
                      onDrag={(x, y) => setOver(columnAt(x, y))}
                      onDrop={(x, y) => drop(w, columnAt(x, y))}
                      onMove={(to) => { if (to !== "resolved") setRefocus(w.id); drop(w, to); }}
                      refocus={refocus === w.id} onRefocused={() => setRefocus(null)}
                      onOpen={() => (w.stage === "resolved" || readOnly ? onOpen(w.id) : onResolve(w.id))} />
                  ))}
                </AnimatePresence>
                <AnimatePresence>{isOver ? (
                  <motion.div key="drop-placeholder" initial={{ opacity: 0, scaleY: 0 }} animate={{ opacity: 1, scaleY: 1 }} exit={{ opacity: 0, scaleY: 0 }} transition={T.state}
                    className="h-16 origin-top rounded-xl border-2 border-dashed border-brand-300 grid place-items-center t-b2 text-brand-700">
                    {c.stage === "resolved" ? "Drop to resolve" : `Move to ${c.title}`}
                  </motion.div>
                ) : null}</AnimatePresence>
              </div>
              {list.length > shown.length || expanded[c.stage] ? (
                <button type="button" onClick={() => setExpanded((e) => ({ ...e, [c.stage]: !e[c.stage] }))} className="block mx-auto mt-3 t-b3 text-ink-2 hover:text-ink cursor-pointer">
                  {expanded[c.stage] ? "Show less" : `+ ${list.length - shown.length} more`}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

function Card({ wo, i, dragging, onDragStart, onDrag, onDrop, onMove, onOpen, refocus, onRefocused, readOnly }: {
  wo: WorkOrder;
  i: number;
  dragging: boolean;
  onDragStart: () => void;
  onDrag: (x: number, y: number) => void;
  onDrop: (x: number, y: number) => void;
  onMove: (to: WorkOrderStage) => void;
  refocus?: boolean;
  onRefocused?: () => void;
  readOnly?: boolean;
  onOpen: () => void;
}) {
  const L = useLookups();
  const a = L.asset.get(wo.assetId);
  const by = L.employee.get(wo.reportedBy);
  // On touch screens cards scroll with the page; the Move button changes their stage instead of dragging.
  const draggable = !useMedia("(pointer: coarse)") && !readOnly;
  const moved = useRef(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const focusTrigger = () => menuWrapRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  // A keyboard move remounts the card in its new column: put focus back on its Move button.
  useEffect(() => {
    if (!refocus) return;
    focusTrigger();
    onRefocused?.();
  }, [refocus, onRefocused]);
  if (!a) return null;
  const d = deadline(wo.promisedOn);
  const tech = wo.technician;
  const moves = readOnly ? [] : movesFor(wo.stage);

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!menuOpen || !menuWrapRef.current) return;
    const items = Array.from(menuWrapRef.current.querySelectorAll<HTMLButtonElement>("button")).slice(1);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(idx + 1) % items.length].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(idx <= 0 ? items.length : idx) - 1].focus();
    }
  };

  return (
    <motion.div layout layoutId={`wo-${wo.id}`}
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { ...T.state, delay: i * 0.03 } }} exit={{ opacity: 0, scale: 0.95 }}
      drag={draggable} dragSnapToOrigin dragElastic={0.9} dragMomentum={false}
      whileDrag={{ scale: 1.02, zIndex: 40, cursor: "grabbing" }}
      onDragStart={() => { moved.current = true; onDragStart(); }}
      onDrag={(_, info) => onDrag(info.point.x, info.point.y)}
      onDragEnd={(_, info) => { onDrop(info.point.x, info.point.y); setTimeout(() => { moved.current = false; }, 0); }}
      onClick={() => { if (!moved.current) onOpen(); }}
      className={cn(
        "group relative card-raised px-3 pt-3 pb-2.5 select-none",
        draggable ? "cursor-grab touch-none" : "cursor-pointer",
        menuOpen && "z-30",
        dragging && "z-40 shadow-[0_24px_48px_-12px_rgb(5_18_18/0.28)]",
      )}>
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); if (!moved.current) onOpen(); }}
          className="flex items-start gap-3 flex-1 min-w-0 text-left rounded-md cursor-pointer focus-ring"
        >
          <Thumb src={a.photo} category={a.category} size={40} className="rounded-md" />
          <span className="min-w-0">
            <span className="block text-[15px] font-medium leading-tight truncate">{a.name}</span>
            <span className="block t-b3 text-ink-2 mt-1">{a.serial}</span>
          </span>
        </button>
        {moves.length > 0 ? (
          <div
            ref={menuWrapRef}
            className={cn(
              "relative shrink-0 -mr-1 -mt-1 transition-opacity duration-[var(--dur-hover)] ease-ariarian",
              menuOpen ? "opacity-100" : "opacity-0 pointer-coarse:opacity-100 group-hover:opacity-100 focus-within:opacity-100",
            )}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onMenuKeyDown}
          >
            <IconButton
              type="button"
              icon={ArrowRightLeft}
              label={`Move ${wo.summary}`}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="size-7 text-ink-2 hover:text-ink"
            />
            <Popover open={menuOpen} onClose={() => { setMenuOpen(false); focusTrigger(); }}>
              {moves.map((to) => (
                <MenuItem
                  key={to}
                  onClick={() => {
                    setMenuOpen(false);
                    onMove(to);
                  }}
                >
                  {STAGE_TITLE[to]}
                </MenuItem>
              ))}
            </Popover>
          </div>
        ) : null}
      </div>
      <p className="text-[15px] mt-2.5">{wo.summary}</p>
      <div className="flex items-center gap-2 mt-2.5">
        {wo.stage === "resolved" ? (
          <>
            <span className="grid place-items-center size-6 rounded-full bg-tint text-[10px] text-ink-2 font-medium">{tech.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
            <span className="t-b3 text-ink-2 truncate">{tech}</span>
            <span className="ml-auto t-b3 text-ink-2 whitespace-nowrap">Closed {monthDay(wo.closedOn!)} • {php(wo.cost ?? 0)}</span>
          </>
        ) : (
          <>
            <PriorityPill p={wo.priority} />
            {wo.stage === "reported" ? (<><Avatar src={by?.avatar} name={by?.name ?? "?"} size={20} /><span className="t-b3 text-ink-2 truncate">{by?.name}</span></>)
              : (<><span className="grid place-items-center size-5 rounded-full bg-tint text-[9px] text-ink-2">{tech[0]}</span><span className="t-b3 text-ink-2 truncate">{tech}</span></>)}
            <span className={cn("ml-auto t-b3 whitespace-nowrap", wo.stage === "reported" ? (d.tier === "over" ? DATE_TIER_CLASS.over : "text-ink-2") : DATE_TIER_CLASS[d.tier])}>
              {wo.stage === "reported" ? (d.tier === "over" ? d.label : `Reported ${monthDay(wo.reportedOn)}`) : d.label}
            </span>
          </>
        )}
      </div>
    </motion.div>
  );
}
