"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Box, Plus, Search, Upload } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useMedia } from "@/lib/use-media";
import { ASSET_CATEGORY, OPERATIONAL_STATUS } from "@/lib/types";
import type { Asset, AssetCategory, OperationalStatus } from "@/lib/types";
import { CATEGORY_ICON, CATEGORY_TONE } from "@/components/ui/primitives";
import { formType } from "@/lib/selectors";
import { php } from "@/lib/format";
import { useExport } from "@/lib/use-export";
import { undecidedDamaged } from "@/lib/dashboard-metrics";
import { Page, PageTitle } from "@/components/shell/topbar";
import { Button, Skeleton } from "@/components/ui/primitives";
import { ExportButton, FilterChips, QueueChip, type FilterValue } from "@/components/ui/table";
import { ChoiceButton, RecordCard, RecordPagination, RecordSearch } from "@/components/ui/record-kit";
import { T } from "@/components/ui/motion";
import { AssetDrawer } from "@/components/assets/asset-drawer";
import { AssetReadOnlyModal, AssetSplitPanel } from "@/components/assets/asset-panels";
import { RegistryHeader, RegistryRows } from "@/components/assets/registry-table";
import { TransferModal } from "@/components/assets/transfer-modal";
import { AssetFormModal, DeleteAssetFlow } from "@/components/assets/asset-form-modal";
import type { ExportFormat } from "@/lib/export";

const PER = 10;

export default function AssetsPage() {
  return (
    <Page crumb="Asset Inventory" icon={Box}>
      <Suspense><Registry /></Suspense>
    </Page>
  );
}

function Registry() {
  const { state, dispatch, toast } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const doExport = useExport();

  const [q, setQ] = useState(params.get("q") ?? "");
  // Category and Status are the toolbar choices; agency and condition arrive from dashboard drill-downs.
  const [category, setCategory] = useState<AssetCategory | null>((params.get("category") as AssetCategory) ?? null);
  const [status, setStatus] = useState<OperationalStatus | null>((params.get("status") as OperationalStatus) ?? null);
  const [extra, setExtra] = useState<FilterValue>(() => {
    const f: FilterValue = {};
    if (params.get("agency")) f.agency = [params.get("agency")!];
    if (params.get("condition")) f.condition = [params.get("condition")!];
    return f;
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [transfer, setTransfer] = useState<string[] | null>(null);
  const [form, setForm] = useState<{ asset: Asset | null } | null>(() => (params.get("new") === "1" ? { asset: null } : null));
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const custodian = state.role === "custodian";
  const openId = params.get("asset");
  const selectedId = params.get("selected");
  const undecided = params.get("queue") === "undecided";

  // Loading skeleton (Figma 4773:5300) on first paint and on every page turn.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const load = (ms = 420) => { setLoading(true); clearTimeout(timer.current); timer.current = setTimeout(() => setLoading(false), ms); };
  useEffect(() => { timer.current = setTimeout(() => setLoading(false), 650); return () => clearTimeout(timer.current); }, []);

  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (v) p.set(k, v); else p.delete(k);
    router.replace(`${path}${p.toString() ? `?${p}` : ""}`, { scroll: false });
  };

  const assets = useMemo(() => (state.registryEmpty ? [] : state.assets), [state.registryEmpty, state.assets]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const queue = undecided ? new Set(undecidedDamaged(state).map((a) => a.id)) : null;
    return assets.filter((a) =>
      (!queue || queue.has(a.id)) &&
      (!needle || `${a.name} ${a.serial} ${a.tag} ${a.id}`.toLowerCase().includes(needle)) &&
      (!category || a.category === category) &&
      (!status || a.operational === status) &&
      (!extra.condition?.length || extra.condition.includes(a.condition)) &&
      (!extra.agency?.length || extra.agency.includes(a.agency)));
  }, [assets, state, undecided, q, category, status, extra]);

  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const p = Math.min(page, pages);
  const shown = rows.slice((p - 1) * PER, p * PER);
  const pageTotal = shown.reduce((s, a) => s + a.cost, 0);
  const selected = selectedId ? assets.find((a) => a.id === selectedId) : undefined;
  // The side panel needs room; on smaller screens a row opens the full record straight away.
  const compact = useMedia("(max-width: 1023px)");
  const split = !!selected && !compact;

  const clearAll = () => { setQ(""); setCategory(null); setStatus(null); setExtra({}); setPage(1); if (undecided) setParam("queue", null); };
  const exportRows = (list: Asset[], fmt: ExportFormat = "csv") => doExport("asset-registry", ["Property No.", "Name", "Category", "Serial", "Operational", "Physical", "Agency", "Office", "Cost"],
    list.map((a) => [a.id, a.name, a.category, a.serial, a.operational, a.condition, a.agency, a.office, a.cost]), fmt);

  return (
    <>
      <PageTitle title="Global Asset Registry"
        sub={`${assets.length} total assets · Last updated March 14, 2026`}
        right={!custodian && <Button variant="primary" size="rec" className="h-9 px-3.5 rounded-lg text-[13px]" onClick={() => setForm({ asset: null })}>Add asset</Button>} />

      {/* Search and filters */}
      <div className="flex flex-wrap items-center gap-2">
        <RecordSearch value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by asset name, serial, or tag" className="w-full md:w-auto md:flex-1" />
        <ChoiceButton label="Category" value={category} options={ASSET_CATEGORY} icons={CATEGORY_ICON} tones={CATEGORY_TONE} onPick={(v) => { setCategory(v); setPage(1); }} />
        <ChoiceButton label="Status" value={status} options={OPERATIONAL_STATUS} onPick={(v) => { setStatus(v); setPage(1); }} align="right" />
        <ExportButton record onPick={(f) => exportRows(rows, f)} />
      </div>
      <FilterChips value={extra} onChange={(v) => { setExtra(v); setPage(1); }}
        extra={undecided ? <QueueChip label="Damaged, no open work order" onClear={() => setParam("queue", null)} /> : undefined} />

      <div className="flex gap-3 items-start mt-6">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <RecordCard>
            <div className="overflow-x-auto overflow-y-hidden scroll-slim">
            <div className={cn(shown.length > 0 && !split && "min-w-[860px]")}>
            <RegistryHeader split={split} />
            <div className="relative min-h-[240px]">
              <AnimatePresence mode="wait" initial={false}>
                {loading ? (
                  <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={T.hover}>
                    {Array.from({ length: Math.max(1, Math.min(PER, shown.length || 8)) }).map((_, i) => (
                      <div key={i} className="flex items-center gap-2.5 h-[60px] px-4 border-b border-line" style={{ opacity: 1 - i * 0.07 }}>
                        <Skeleton className="size-9 rounded-[8px]" /><Skeleton className="h-3 w-40" />
                        <span className="flex-1" /><Skeleton className="h-6 w-24 rounded-full" /><Skeleton className="h-3 w-16 ml-8" />
                      </div>
                    ))}
                  </motion.div>
                ) : shown.length === 0 ? (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={T.hover}>
                    <EmptyState q={q} filtered={undecided || !!category || !!status || Object.values(extra).some((v) => v.length)} total={assets.length}
                      onClear={clearAll} onSearchAll={() => { setCategory(null); setStatus(null); setExtra({}); if (undecided) setParam("queue", null); }} onAdd={() => setForm({ asset: null })}
                      onImport={() => { dispatch({ type: "registryEmpty", on: false }); toast({ title: "Imported procurement CSV", body: `${state.assets.length} assets restored`, tone: "good" }); load(700); }} />
                  </motion.div>
                ) : (
                  <motion.div key={`page-${p}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={T.hover}>
                    <RegistryRows
                      assets={shown}
                      split={split}
                      selectedId={selectedId}
                      onSelect={(id) => (compact ? setParam("asset", id) : setParam("selected", selectedId === id ? null : id))}
                      onView={(id) => setParam("asset", id)}
                      flash={flash}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            </div>
            </div>

            {assets.length > 0 && (
              <RecordPagination page={p} pages={pages} from={(p - 1) * PER + 1} to={(p - 1) * PER + shown.length} total={rows.length} noun="assets" per={PER}
                onPage={(n) => { setPage(n); load(); }} />
            )}
          </RecordCard>

          {assets.length > 0 && (
            <div className="flex items-start justify-between leading-[1.4]">
              <p className="text-[12px] text-ink-2">Visible-page value only · not the portfolio total</p>
              <motion.p key={pageTotal} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="text-[14px] font-medium text-deep tnum">{php(pageTotal)}</motion.p>
            </div>
          )}
        </div>

        <AssetSplitPanel asset={split ? selected : undefined} onClose={() => setParam("selected", null)} onOpen={(id) => setParam("asset", id)} />
      </div>

      {custodian ? (
        <AssetReadOnlyModal asset={openId ? state.assets.find((a) => a.id === openId) : undefined} onClose={() => setParam("asset", null)} />
      ) : (
        <AssetDrawer assetId={openId} onClose={() => setParam("asset", null)} onTransfer={(id) => setTransfer([id])} onEdit={(a) => setForm({ asset: a })} onDelete={(a) => setDeleting([a.id])} />
      )}
      <TransferModal open={!!transfer} assetIds={transfer ?? []} onClose={() => setTransfer(null)} />
      <DeleteAssetFlow assetIds={deleting} onClose={() => setDeleting(null)} onDeleted={() => { setParam("asset", null); }} />
      <AssetFormModal open={!!form && !custodian} asset={form?.asset ?? null} onClose={() => { setForm(null); if (params.get("new")) setParam("new", null); }}
        onSaved={(a, isNew) => {
          if (isNew) { clearAll(); }
          setFlash(a.id); setTimeout(() => setFlash(null), 1600);
          toast({ title: isNew ? `${a.name} registered` : `${a.name} updated`, body: isNew ? `${a.id} • ${formType(a)} applies` : "Changes saved to the registry", tone: "good" });
        }} />
    </>
  );
}

/** Empty registry (Figma 4773:4704) and No results (4773:5002), restyled into the record card. */
function EmptyState({ q, filtered, total, onClear, onSearchAll, onAdd, onImport }: {
  q: string; filtered: boolean; total: number; onClear: () => void; onSearchAll: () => void; onAdd: () => void; onImport: () => void;
}) {
  const { state } = useStore();
  const manage = state.role === "admin";
  const qMatches = q ? state.assets.filter((a) => `${a.name} ${a.serial} ${a.tag}`.toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={T.page} className="py-16 px-6 text-center">
      <motion.span initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={T.spring}
        className={cn("inline-grid place-items-center size-12 rounded-[12px]", total === 0 ? "bg-brand-100 text-brand-600" : "bg-head border border-rule text-ink-2")}>
        {total === 0 ? <Plus size={20} /> : <Search size={19} />}
      </motion.span>
      {total === 0 ? (
        <>
          <h3 className="text-[20px] font-semibold text-deep mt-3">No assets registered yet</h3>
          <p className="t-b2 text-ink-2 max-w-[420px] mx-auto mt-1">Register your first asset, or import the procurement CSV to bring an existing inventory in. Every asset needs a custodian before it can be issued a PAR or ICS.</p>
          {manage && <div className="flex justify-center gap-2 mt-5"><Button variant="primary" size="rec" className="h-9 px-3.5 rounded-lg text-[13px]" onClick={onAdd}>Add asset</Button><Button variant="record" size="rec" className="bg-white border border-line h-9 px-3.5 rounded-lg text-[13px]" icon={Upload} onClick={onImport}>Import CSV</Button></div>}
        </>
      ) : (
        <>
          <h3 className="text-[20px] font-semibold text-deep mt-3">No assets match these filters</h3>
          <p className="t-b2 text-ink-2 max-w-[440px] mx-auto mt-1">
            {q ? <>“{q}”{filtered ? " with the current filters" : ""} returns nothing.{qMatches.length > 0 && ` ${qMatches.length} of the ${total} assets match “${q}” — ${qMatches.map((a) => a.condition).filter((v, i, xs) => xs.indexOf(v) === i).join(", ")} condition.`}</> : "Try removing a filter to widen the search."}
          </p>
          <div className="flex justify-center gap-2 mt-5"><Button variant="record" size="rec" className="bg-white border border-line h-9 px-3.5 rounded-lg text-[13px]" onClick={onClear}>Clear filters</Button>{q && filtered && <Button variant="record" size="rec" className="bg-white border border-line h-9 px-3.5 rounded-lg text-[13px]" onClick={onSearchAll}>Search all assets</Button>}</div>
        </>
      )}
    </motion.div>
  );
}
