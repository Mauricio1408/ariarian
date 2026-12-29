"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Box, ChevronsUpDown, ChevronLeft, ChevronRight, Folder, MoreHorizontal, PhilippinePeso, Plus, User } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CAPITALISATION_THRESHOLD } from "@/lib/types";
import type { Employee, EmployeeStatus } from "@/lib/types";
import { OFFICES } from "@/lib/seed";
import { php } from "@/lib/format";
import { useCanManage } from "@/lib/permissions";
import { useExport } from "@/lib/use-export";
import { Page, PageTitle } from "@/components/shell/topbar";
import { Avatar, Button, Checkbox, CountUp, Pill } from "@/components/ui/primitives";
import { ResizableHeader, TableScroll, useColumns } from "@/components/ui/columns";
import { FIELD_ICON as F } from "@/lib/field-icons";
import { ExportButton, FilterChips, FilterMenu, Pager, SearchBox, SortMenu, Th, rowMotion, type FilterValue } from "@/components/ui/table";
import { KpiCard } from "@/components/ui/kpi";
import { BulkBar } from "@/components/ui/bulk-bar";
import { T } from "@/components/ui/motion";
import { Popover } from "@/components/ui/overlay";
import { TransferModal } from "@/components/assets/transfer-modal";
import { EmployeeDrawer } from "@/components/employees/employee-drawer";
import { EmployeeFormModal } from "@/components/employees/employee-form-modal";

type TabKey = "Active" | "On Leave" | "Clearance" | "All";

export default function EmployeesPage() {
  return <Page crumb="Employees" icon={User}><Suspense><Employees /></Suspense></Page>;
}

function Employees() {
  const { state, issueForms, toast } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const doExport = useExport();
  const manage = useCanManage();
  const tab = (params.get("tab") as TabKey) ?? "Active";
  const openId = params.get("employee");

  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<FilterValue>({});
  const [sort, setSort] = useState<{ key: "name" | "assets" | "value" | "office"; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);
  const cols = useColumns(manage ? "employees" : "employees-view", [...(manage ? [{ w: 32, fixed: true }] : []), { w: 200, min: 160 }, { w: 120 }, { w: 150 }, { w: "fr" }, { w: 72 }, { w: 112 }, { w: 104, min: 96 }]);
  const [per, setPer] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [transfer, setTransfer] = useState<string[] | null>(null);
  const [form, setForm] = useState<{ e: Employee | null } | null>(null);
  const [perOpen, setPerOpen] = useState(false);

  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (v) p.set(k, v); else p.delete(k);
    router.replace(`${path}${p.toString() ? `?${p}` : ""}`, { scroll: false });
  };

  const stats = useMemo(() => {
    const held = new Map<string, { n: number; v: number }>();
    for (const a of state.assets) if (a.custodianId) {
      const h = held.get(a.custodianId) ?? { n: 0, v: 0 }; h.n++; h.v += a.cost; held.set(a.custodianId, h);
    }
    return held;
  }, [state.assets]);

  const counts: Record<TabKey, number> = {
    Active: state.employees.filter((e) => e.status === "Active").length,
    "On Leave": state.employees.filter((e) => e.status === "On Leave").length,
    Clearance: state.employees.filter((e) => e.status === "Clearance").length,
    All: state.employees.length,
  };
  const holders = state.employees.filter((e) => (stats.get(e.id)?.n ?? 0) > 0).length;
  const unassigned = state.assets.filter((a) => !a.custodianId).length;
  const clearance = state.employees.filter((e) => e.status === "Clearance");
  const pastDeadline = clearance.filter((e) => (e.clearanceDeadline ?? "9999") < "2026-03-14").length;
  const clearanceHolding = clearance.filter((e) => (stats.get(e.id)?.n ?? 0) > 0);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let r = state.employees
      .filter((e) => tab === "All" || e.status === (tab as EmployeeStatus))
      .filter((e) => !needle || `${e.name} ${e.id} ${e.office} ${e.position}`.toLowerCase().includes(needle))
      .filter((e) => !filters.office?.length || filters.office.includes(e.office))
      .filter((e) => !filters.holding?.length || filters.holding.includes((stats.get(e.id)?.n ?? 0) > 0 ? "Holds assets" : "No assets"));
    // Default order mirrors the design: largest accountability among named custodians first.
    const v = (e: Employee) => stats.get(e.id)?.v ?? 0;
    if (sort) {
      const d = sort.dir === "asc" ? 1 : -1;
      const key = (e: Employee) => sort.key === "name" ? e.name : sort.key === "office" ? e.office : sort.key === "assets" ? stats.get(e.id)?.n ?? 0 : v(e);
      r = [...r].sort((a, b) => (key(a) > key(b) ? d : key(a) < key(b) ? -d : 0));
    } else {
      const pin = ["DOST-2019-0117", "DOST-2020-0342", "DOST-2021-0088", "DOST-2018-0225", "DOST-2017-0056", "DOST-2015-0311"];
      r = [...r].sort((a, b) => {
        const ia = pin.indexOf(a.id), ib = pin.indexOf(b.id);
        if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        return v(b) - v(a);
      });
    }
    return r;
  }, [state.employees, tab, q, filters, sort, stats]);

  const pages = Math.max(1, Math.ceil(rows.length / per));
  const p = Math.min(page, pages);
  const shown = rows.slice((p - 1) * per, p * per);
  const allOnPage = shown.length > 0 && shown.every((e) => selected.has(e.id));

  const selectedAssets = () => state.assets.filter((a) => a.custodianId && selected.has(a.custodianId)).map((a) => a.id);

  return (
    <>
      <PageTitle title="Employees" sub="Property custodians and asset accountability across DOST." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-5 -mt-1">
        <KpiCard i={0} label="Total Employees" tone="good" value={<CountUp value={state.employees.length} />} delta={<>▲ {Math.max(2, state.employees.length - 46)} this quarter</>} onClick={() => setParam("tab", "All")} />
        <KpiCard i={1} label="With Assets Assigned" tone="brand" value={<CountUp value={holders} />} delta={`${Math.round((holders / state.employees.length) * 100)}% of staff`} />
        <KpiCard i={2} label="Assets Unassigned" tone="warn" value={<CountUp value={unassigned} />} delta={`of ${state.assets.length} assets • ${Math.round((unassigned / state.assets.length) * 100)}%`} onClick={() => router.push("/assets")} />
        <KpiCard i={3} label="Pending Clearance" tone="bad" value={<CountUp value={clearance.length} />} delta={`${pastDeadline} past deadline`} onClick={() => setParam("tab", "Clearance")} active={tab === "Clearance"} />
      </div>

      <div className="mt-6">
        <div role="tablist" className="seg">
          {(["Active", "On Leave", "Clearance", "All"] as TabKey[]).map((k) => {
            const active = tab === k;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={active}
                data-on={active ? "true" : undefined}
                onClick={() => { setParam("tab", k === "Active" ? null : k); setPage(1); setSelected(new Set()); }}
                className="seg-item inline-flex items-center gap-1.5 cursor-pointer focus-ring transition-colors duration-[120ms]"
              >
                <span>{k}</span>
                <span className={cn("tnum text-[11px] rounded-full px-1.5 min-w-[20px] h-[18px] grid place-items-center", active ? "bg-muted text-ink" : "text-ink-2")}>{counts[k]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-5">
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by name, employee ID, or office" className="w-full md:w-auto md:flex-1 md:min-w-[260px] xl:flex-none xl:w-[440px]" />
        <div className="ml-2 hidden md:block"><Pager page={p} pages={pages} onPage={setPage} /></div>
        <div className="flex flex-wrap items-center gap-2 md:ml-auto">
          <SortMenu value={sort} onChange={setSort} options={[{ key: "name", label: "Name", icon: User }, { key: "office", label: "Office", icon: Folder }, { key: "assets", label: "Assets held", icon: Box }, { key: "value", label: "Accountable", icon: PhilippinePeso }]} />
          <FilterMenu value={filters} onChange={(v) => { setFilters(v); setPage(1); }} groups={[{ key: "office", label: "Office", options: [...OFFICES] }, { key: "holding", label: "Custody", options: ["Holds assets", "No assets"] }]} />
          {manage && <Button variant="primary" iconRight={Plus} className="h-9 px-3.5 rounded-lg text-[13px]" onClick={() => setForm({ e: null })}>Add Employee</Button>}
          <ExportButton onPick={(fmt) => doExport("employees.csv", ["Employee ID", "Name", "Position", "Office", "Assets", "Accountable", "Status"], rows.map((e) => [e.id, e.name, e.position, e.office, stats.get(e.id)?.n ?? 0, stats.get(e.id)?.v ?? 0, e.status]), fmt)} />
        </div>
      </div>
      <FilterChips value={filters} onChange={setFilters} />

      <AnimatePresence initial={false}>
        {tab === "Clearance" && clearanceHolding.length > 0 && (
          <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={T.state} className="overflow-hidden">
            <span className="block mt-5 rounded-lg bg-bad-soft/40 px-4 py-3 t-b2 text-bad-text">
              Clearance closes only when every assigned asset is transferred. {clearanceHolding.map((e) => e.name).join(" and ")} still hold {clearanceHolding.reduce((s, e) => s + (stats.get(e.id)?.n ?? 0), 0)} assets between them.
            </span>
          </motion.p>
        )}
      </AnimatePresence>

      <section className="bg-white border border-line rounded-xl overflow-hidden mt-5">
        <TableScroll>
        <ResizableHeader cols={cols} className="h-[60px] px-5 border-b border-line">
          {manage && <Checkbox checked={allOnPage} indeterminate={!allOnPage && shown.some((e) => selected.has(e.id))} label="Select page"
            onChange={() => setSelected((s) => { const n = new Set(s); shown.forEach((e) => (allOnPage ? n.delete(e.id) : n.add(e.id))); return n; })} />}
          <Th icon={F.person}>Employee</Th><Th icon={F.employeeId}>Employee ID</Th><Th icon={F.position}>Position</Th><Th icon={F.office}>Office</Th>
          <Th icon={F.assets} className="justify-end">Assets</Th><Th icon={F.value} className="justify-end">Accountable</Th><Th icon={F.status} className="justify-end">Status</Th>
        </ResizableHeader>
        <div className="min-h-[120px]">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.length === 0 && (
              <motion.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-14 text-center t-b2 text-ink-2">No employees match. <button onClick={() => { setQ(""); setFilters({}); }} className="text-brand-600 hover:underline cursor-pointer">Clear search</button></motion.p>
            )}
            {shown.map((e, i) => {
              const s = stats.get(e.id); const sel = selected.has(e.id);
              return (
                <motion.div key={`${tab}-${e.id}`} {...rowMotion(i)} onClick={() => setParam("employee", e.id)} style={cols.style}
                  className={cn("group grid items-center h-[73px] px-5 border-b border-line cursor-pointer transition-colors duration-[120ms]", sel ? "bg-brand-50" : "hover:bg-tint")}>
                  {manage && <Checkbox checked={sel} label={`Select ${e.name}`} onChange={() => setSelected((x) => { const n = new Set(x); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n; })} />}
                  <span className="flex items-center gap-3 min-w-0"><Avatar src={e.avatar} name={e.name} size={32} />
                    <span className="min-w-0"><span className="block text-[14px] truncate">{e.name}</span><span className="block t-b3 text-ink-2 truncate">{e.email}</span></span></span>
                  <span className="text-[14px] tnum">{e.id}</span>
                  <span className="text-[14px] pr-2 leading-tight">{e.position}</span>
                  <span className="text-[14px] pr-2">DOST {e.office}</span>
                  <span className="text-[14px] text-right tnum">{s?.n ?? 0}</span>
                  <span className="text-[14px] text-right tnum">{php(s?.v ?? 0)}</span>
                  <span className="flex justify-end items-center gap-1">
                    <Pill tone={e.status === "Active" ? "good" : e.status === "Clearance" ? "bad" : "warn"}>{e.status}</Pill>
                    <MoreHorizontal size={16} className="text-ink-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        </TableScroll>
        <div className="flex flex-wrap items-center min-h-[50px] px-4 sm:px-5 py-2 t-b2 text-ink-2">
          <div className="relative">
            <button onClick={() => setPerOpen((o) => !o)} className="flex items-center gap-1 cursor-pointer hover:text-ink">Rows per page <span className="text-ink ml-1.5">{per}</span><ChevronsUpDown size={13} /></button>
            <Popover open={perOpen} onClose={() => setPerOpen(false)} className="min-w-0 p-1 rounded-lg">
                {[6, 10, 20].map((n) => <button key={n} onClick={() => { setPer(n); setPage(1); setPerOpen(false); }} className={cn("block w-14 h-8 rounded-md cursor-pointer hover:bg-tint", n === per && "bg-brand-100 text-brand-700")}>{n}</button>)}
            </Popover>
          </div>
          <span className="ml-auto tnum">{rows.length ? (p - 1) * per + 1 : 0}–{(p - 1) * per + shown.length} of {rows.length}</span>
          <div className="flex items-center gap-1 ml-4">
            <button disabled={p <= 1} onClick={() => setPage(p - 1)} aria-label="Previous page" className="size-7 grid place-items-center rounded hover:bg-tint disabled:opacity-30 cursor-pointer"><ChevronLeft size={14} /></button>
            {Array.from({ length: Math.min(pages, 5) }, (_, i) => i + 1).map((n) => (
              <button key={n} onClick={() => setPage(n)} aria-label={`Page ${n}`} aria-current={n === p ? "page" : undefined} className={cn("relative size-7 hidden sm:grid place-items-center rounded cursor-pointer tnum", n === p ? "text-ink font-semibold" : "hover:bg-tint")}>
                {n === p && <motion.span layoutId="emp-page" transition={T.spring} className="absolute inset-0 rounded bg-tint" />}<span className="relative">{n}</span>
              </button>
            ))}
            <button disabled={p >= pages} onClick={() => setPage(p + 1)} aria-label="Next page" className="size-7 grid place-items-center rounded hover:bg-tint disabled:opacity-30 cursor-pointer"><ChevronRight size={14} /></button>
          </div>
        </div>
      </section>

      <BulkBar count={manage ? selected.size : 0} onClear={() => setSelected(new Set())} actions={[
        { label: "Transfer assets", run: () => { const ids = selectedAssets(); if (!ids.length) { toast({ title: "Selected staff hold no assets", tone: "bad" }); return; } setTransfer(ids); } },
        { label: "Generate PAR/ICS", run: () => {
          const ids = [...selected].filter((id) => (stats.get(id)?.n ?? 0) > 0).flatMap((id) => issueForms(id));
          if (!ids.length) { toast({ title: "Selected staff hold no assets", tone: "bad" }); return; }
          toast({ title: `${ids.length} property form${ids.length > 1 ? "s" : ""} generated`, body: `₱${CAPITALISATION_THRESHOLD.toLocaleString()} threshold splits PAR and ICS`, tone: "good" });
          router.push(`/forms/${ids[0]}`);
        } },
        { label: "Export", run: () => doExport("employees-selected.csv", ["Employee ID", "Name", "Office", "Assets", "Accountable"], state.employees.filter((e) => selected.has(e.id)).map((e) => [e.id, e.name, e.office, stats.get(e.id)?.n ?? 0, stats.get(e.id)?.v ?? 0])) },
      ]} />

      <EmployeeDrawer employeeId={openId} onClose={() => setParam("employee", null)} onTransfer={(ids) => setTransfer(ids)} onEdit={(id) => setForm({ e: state.employees.find((x) => x.id === id)! })} />
      <TransferModal open={!!transfer} assetIds={transfer ?? []} onClose={() => setTransfer(null)} onDone={() => setSelected(new Set())} />
      <EmployeeFormModal open={!!form} employee={form?.e ?? null} onClose={() => setForm(null)} />
    </>
  );
}
