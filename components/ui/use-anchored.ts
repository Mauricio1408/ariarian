"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

const EDGE = 12;

export interface Placement { side: "top" | "bottom"; left: number; maxHeight: number }

/**
 * Where a popup of `size` goes next to `anchor`: the preferred side if it fits, otherwise the side
 * with more room, never closer than 12px to a screen edge. `maxHeight` is the room on that side.
 */
export function placePopup(anchor: { top: number; bottom: number; left: number; right: number }, size: { width: number; height: number },
  view: { width: number; height: number }, { align = "left", gap = 8, prefer = "bottom" }: { align?: "left" | "right"; gap?: number; prefer?: "top" | "bottom" } = {}): Placement {
  const room = { top: anchor.top - gap - EDGE, bottom: view.height - anchor.bottom - gap - EDGE };
  const other = prefer === "top" ? "bottom" : "top";
  const side = size.height <= room[prefer] || room[prefer] >= room[other] ? prefer : other;
  const left = align === "right" ? anchor.right - size.width : anchor.left;
  return { side, left: Math.max(EDGE, Math.min(left, view.width - size.width - EDGE)), maxHeight: Math.max(0, room[side]) };
}

/**
 * Keeps a popup next to its parent element and inside the screen. The popup joins the browser's top
 * layer, so scrolling modals and cards cannot clip it, but stays where it is in the DOM, so focus
 * traps and outside-click checks still see it as part of its field. Calls `onHide` once the field
 * itself is scrolled out of view.
 */
export function useAnchored(open: boolean, ref: React.RefObject<HTMLElement | null>, { align, gap = 8, maxHeight = Infinity, matchWidth = false, onHide }: {
  align?: "left" | "right"; gap?: number; maxHeight?: number; matchWidth?: boolean; onHide: () => void;
}) {
  const hide = useRef(onHide);
  useEffect(() => { hide.current = onHide; });

  useLayoutEffect(() => {
    const el = ref.current;
    const anchor = el?.parentElement;
    if (!open || !el || !anchor) return;
    if (typeof el.showPopover === "function" && !el.hasAttribute("popover")) {
      el.setAttribute("popover", "manual");
      el.showPopover();
    }
    let side: Placement["side"] = "bottom";
    const place = () => {
      const a = anchor.getBoundingClientRect();
      const view = { width: document.documentElement.clientWidth, height: window.innerHeight };
      if (matchWidth) el.style.width = `${a.width}px`;
      const height = Math.min(maxHeight, el.scrollHeight + el.offsetHeight - el.clientHeight);
      const p = placePopup(a, { width: el.offsetWidth, height }, view, { align, gap, prefer: side });
      side = p.side;
      Object.assign(el.style, {
        left: `${p.left}px`, right: "auto",
        top: side === "bottom" ? `${a.bottom + gap}px` : "auto",
        bottom: side === "top" ? `${window.innerHeight - a.top + gap}px` : "auto",
        maxHeight: `${Math.min(maxHeight, p.maxHeight)}px`,
        transformOrigin: `${side === "bottom" ? "top" : "bottom"} ${align === "right" ? "right" : "left"}`,
      });
    };
    place();

    const onScroll = (e: Event) => { if (!el.contains(e.target as Node)) place(); };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", place);
    const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    size?.observe(el);
    size?.observe(anchor);
    for (const child of el.children) size?.observe(child);
    const seen = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) hide.current(); });
    seen?.observe(anchor);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", place);
      size?.disconnect();
      seen?.disconnect();
    };
  }, [open, ref, align, gap, maxHeight, matchWidth]);
}
