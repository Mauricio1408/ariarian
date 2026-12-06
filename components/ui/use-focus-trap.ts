"use client";

import { useEffect } from "react";

const TABBABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
].join(",");

function tabbables(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => !el.closest("[inert],[hidden]"));
}

/**
 * Focus traps stack like the Escape stack in overlay.tsx: a modal opened over a drawer
 * owns Tab until it closes, then the drawer takes it back.
 */
const trapStack: React.RefObject<HTMLElement | null>[] = [];
let tabBound = false;

function onTab(e: KeyboardEvent) {
  if (e.key !== "Tab" || !trapStack.length) return;
  const root = trapStack[trapStack.length - 1].current;
  if (!root) return;
  const items = tabbables(root);
  if (!items.length) { e.preventDefault(); root.focus(); return; }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement as HTMLElement | null;
  const inside = !!active && root.contains(active);
  if (e.shiftKey && (!inside || active === first || active === root)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (!inside || active === last)) { e.preventDefault(); first.focus(); }
}

/** Move focus into `ref` while `open`, keep Tab inside it, and give focus back on close. */
export function useFocusTrap(open: boolean, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    if (!tabBound) { document.addEventListener("keydown", onTab); tabBound = true; }
    const opener = document.activeElement as HTMLElement | null;
    trapStack.push(ref);

    const root = ref.current;
    if (root && !root.contains(document.activeElement)) {
      const target = root.querySelector<HTMLElement>("[data-autofocus]") ?? tabbables(root)[0] ?? root;
      if (target === root && !root.hasAttribute("tabindex")) root.tabIndex = -1;
      target.focus({ preventScroll: true });
    }

    return () => {
      const i = trapStack.lastIndexOf(ref);
      const wasTop = i >= 0 && i === trapStack.length - 1;
      if (i >= 0) trapStack.splice(i, 1);
      // An overlay closing underneath another (drawer behind "Asset deleted") must not steal focus.
      if (wasTop && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, ref]);
}
