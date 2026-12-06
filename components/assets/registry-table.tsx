"use client";

import type { Asset } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Thumb } from "@/components/ui/primitives";
import { OP_TONE, StatusPill } from "@/components/assets/record";

// Column widths from Figma 4773:1908 (list) and 4773:2065 (split view).
export const LIST_COLS = [108, 168, 150, 130, 72] as const;
export const SPLIT_COLS = [110, 80] as const;

export interface RegistryRowsProps {
  assets: Asset[];
  split: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onView: (id: string) => void;
  flash?: string | null;
}

function RegistryColGroup({ split }: { split: boolean }) {
  const cols = split ? SPLIT_COLS : LIST_COLS;
  // Trailing column includes 16px (`pr-4`) so cell content widths match LIST_COLS / SPLIT_COLS.
  return (
    <colgroup>
      <col />
      {cols.map((w, i) => (
        <col key={i} style={{ width: i === cols.length - 1 ? w + 16 : w }} />
      ))}
    </colgroup>
  );
}

function RegistryThead({ split, hidden }: { split: boolean; hidden?: boolean }) {
  return (
    <thead className={cn(hidden && "sr-only")}>
      <tr className="h-[42px] bg-head text-[12px] leading-[1.4] text-ink-2">
        <th scope="col" className="pl-4 pr-3 font-normal text-left">Asset</th>
        {split ? (
          <>
            <th scope="col" className="font-normal text-left">Status</th>
            <th scope="col" className="pr-4 font-normal text-left">Condition</th>
          </>
        ) : (
          <>
            <th scope="col" className="font-normal text-left">Category</th>
            <th scope="col" className="font-normal text-left">Serial ID</th>
            <th scope="col" className="font-normal text-left">Operational status</th>
            <th scope="col" className="font-normal text-left">Physical condition</th>
            <th scope="col" className="pr-4 font-normal text-left">Action</th>
          </>
        )}
      </tr>
    </thead>
  );
}

/**
 * Visible header band. It sits outside the page/loading cross-fade so it never blinks;
 * the real table carries a visually hidden <thead> for assistive tech.
 */
export function RegistryHeader({ split }: { split: boolean }) {
  return (
    <table className="w-full table-fixed" aria-hidden>
      <RegistryColGroup split={split} />
      <RegistryThead split={split} />
    </table>
  );
}

export function RegistryRows({ assets, split, selectedId, onSelect, onView, flash }: RegistryRowsProps) {
  return (
    <table className="w-full table-fixed">
      <RegistryColGroup split={split} />
      <RegistryThead split={split} hidden />
      <tbody>
        {assets.map((a) => {
          const sel = selectedId === a.id;
          return (
            <tr
              key={a.id}
              onClick={() => onSelect(a.id)}
              className={cn(
                "h-[60px] border-b border-rule cursor-pointer transition-colors duration-(--dur-hover) ease-ariarian",
                sel ? "bg-pick" : "bg-white hover:bg-tint",
                flash === a.id && "bg-good-soft/50",
              )}
            >
              <td className={cn("pl-4 pr-3", sel && "shadow-[inset_3px_0_0_var(--color-brand-500)]")}>
                <button
                  type="button"
                  aria-pressed={sel}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(a.id);
                  }}
                  className="w-full min-w-0 flex items-center gap-2.5 text-left rounded-[8px] cursor-pointer focus-ring focus-visible:bg-brand-50"
                >
                  <Thumb src={a.photo} category={a.category} size={36} className="rounded-[8px]" />
                  <span className="min-w-0 flex flex-col gap-0.5 leading-[1.4]">
                    <span className="text-[14px] font-medium text-deep truncate">{a.name}</span>
                    {split ? <span className="text-[12px] text-ink-2 truncate">{a.serial}</span> : null}
                  </span>
                </button>
              </td>
              {split ? (
                <>
                  <td>
                    <StatusPill size="sm" tone={OP_TONE[a.operational]}>{a.operational}</StatusPill>
                  </td>
                  <td className="pr-4 text-[12px] text-deep">{a.condition}</td>
                </>
              ) : (
                <>
                  <td className="px-4 text-[14px] text-n-600 truncate">{a.category}</td>
                  <td className="px-4 text-[14px] text-n-600 truncate">{a.serial}</td>
                  <td>
                    <StatusPill size="sm" tone={OP_TONE[a.operational]}>{a.operational}</StatusPill>
                  </td>
                  <td className="text-[14px] text-deep">{a.condition}</td>
                  <td className="pr-4">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onView(a.id);
                      }}
                      className="text-left text-[14px] font-medium text-brand-700 hover:text-brand-800 hover:underline underline-offset-2 cursor-pointer rounded-[4px] focus-ring"
                    >
                      View →
                    </button>
                  </td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
