"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Bell, Box, Clock, Coins, LayoutGrid, LogOut, PanelLeft, PanelLeftOpen, RotateCcw, Settings, User, UserRound, Inbox, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { openOrders } from "@/lib/selectors";
import { Avatar } from "@/components/ui/primitives";
import { T } from "@/components/ui/motion";
import { useEscape } from "@/components/ui/overlay";
import { useShell } from "./shell-context";

interface Item { href: string; label: string; icon: LucideIcon; badge?: number; badgeTone?: "warn" | "brand"; match?: (p: string) => boolean; onClick?: () => void }

export function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const { state, me, dispatch, toast } = useStore();
  const { collapsed, setCollapsed, setNotificationsOpen, openSettings, notificationsOpen, settingsTab } = useShell();
  const [menu, setMenu] = useState(false);
  const account = useRef<HTMLDivElement>(null);
  useEscape(menu, () => setMenu(false), false);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!account.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  // Sidebar Button.md — the Maintenance badge counts work orders awaiting triage.
  const triage = openOrders(state).filter((w) => w.stage === "reported").length;
  const unread = state.notifications.filter((n) => !n.read).length;

  const main: Item[] = [
    { href: "/", label: "Dashboard", icon: LayoutGrid, match: (p) => p === "/" },
    { href: "/assets", label: "Asset Inventory", icon: Box },
    { href: "/employees", label: "Employees", icon: User },
    { href: "/audit-log", label: "Audit Log", icon: Clock },
    { href: "/maintenance", label: "Maintenance", icon: Wrench, badge: triage, badgeTone: "warn" },
    { href: "/financial-reports", label: "Financial Reports", icon: Coins },
  ];
  const support: Item[] = [
    { href: "#notifications", label: "Notifications", icon: Bell, badge: unread, badgeTone: "brand", onClick: () => setNotificationsOpen(true) },
    { href: "#settings", label: "Settings", icon: Settings, onClick: () => openSettings("Profile") },
  ];
  const isActive = (i: Item) => {
    if (i.href === "#notifications") return notificationsOpen;
    if (i.href === "#settings") return settingsTab !== null;
    return i.match ? i.match(path) : path.startsWith(i.href);
  };
  const overlayOpen = notificationsOpen || settingsTab !== null;

  return (
    <motion.aside
      animate={{ width: collapsed ? 58 : 250 }}
      transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
      className="sticky top-2 m-2 h-[calc(100vh-16px)] shrink-0 bg-canvas border border-outline rounded-[var(--radius-panel)] flex flex-col z-[35] no-print"
    >
      {/* Brand — collapsed (Figma Sidebar · State=Compressed 121:788): the logo doubles as the expand control */}
      <div className={cn("h-14 flex items-center shrink-0", collapsed ? "justify-center" : "px-4 gap-2.5")}>
        {collapsed ? (
          <button onClick={() => setCollapsed(false)} aria-label="Expand sidebar"
            className="group relative grid place-items-center size-9 rounded-lg bg-brand-100 cursor-pointer focus-ring">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo.svg" alt="" width={18} height={18} className="transition-opacity duration-[120ms] group-hover:opacity-0 group-focus-visible:opacity-0" />
            <PanelLeftOpen size={16} strokeWidth={1.75} className="absolute text-ink opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100 group-focus-visible:opacity-100" />
            <RailTip>Expand sidebar</RailTip>
          </button>
        ) : (
          <>
            <Link href="/" className="flex items-center gap-2.5 min-w-0 focus-ring rounded-md">
              <span className="grid place-items-center size-7 rounded-[7px] bg-brand-100 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/logo.svg" alt="" width={18} height={18} />
              </span>
              <span className="text-[16px] font-semibold tracking-[-0.01em] whitespace-nowrap text-ink">DOST Ari<span className="text-brand-500">Arian</span></span>
            </Link>
            <button onClick={() => setCollapsed(true)} aria-label="Collapse sidebar" title="Collapse sidebar"
              className="ml-auto grid place-items-center size-7 rounded-md text-ink-2 hover:text-ink hover:bg-black/[0.04] transition-colors duration-[120ms] cursor-pointer focus-ring">
              <PanelLeft size={16} strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>

      <Section label="Main Navigation" collapsed={collapsed}>
        {main.map((i) => <NavItem key={i.href} item={i} active={!overlayOpen && isActive(i)} collapsed={collapsed} group="main" />)}
      </Section>

      <div className="flex-1" />

      <Section label="Support" collapsed={collapsed}>
        {support.map((i) => <NavItem key={i.href} item={i} active={isActive(i)} collapsed={collapsed} group="support" />)}
      </Section>

      {/* Profile card → demo controls */}
      <div ref={account} className={cn("relative pb-3 pt-2", collapsed ? "px-2.5" : "px-3")}>
        <AnimatePresence>
          {menu && (
            <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, transition: { duration: 0.12 } }} transition={T.state}
              className="absolute bottom-[calc(100%+4px)] left-3 w-[264px] rounded-xl bg-white shadow-overlay border border-line p-1.5 z-30">
              <p className="text-[11px] font-medium text-ink-2 px-2.5 pt-1.5 pb-1">Prototype controls</p>
              <MenuButton icon={UserRound} onClick={() => {
                const next = state.role === "admin" ? "custodian" : "admin";
                dispatch({ type: "role", role: next }); setMenu(false);
                toast({ title: next === "custodian" ? "Viewing as Juan Dela Cruz" : "Viewing as Mauricio Bergancia", body: next === "custodian" ? "Property custodian · Financial Reports and Export are restricted" : "Administrative Officer V · full access" });
              }}>
                View as {state.role === "admin" ? "custodian (Juan Dela Cruz)" : "admin (Mauricio Bergancia)"}
              </MenuButton>
              <MenuButton icon={Inbox} onClick={() => { dispatch({ type: "registryEmpty", on: !state.registryEmpty }); setMenu(false); router.push("/assets"); }}>
                {state.registryEmpty ? "Restore registry" : "Preview empty registry"}
              </MenuButton>
              <MenuButton icon={RotateCcw} onClick={() => { dispatch({ type: "reset" }); setMenu(false); toast({ title: "Demo data reset", body: "Every screen is back to March 14, 2026", tone: "good" }); }}>
                Reset demo data
              </MenuButton>
              <div className="h-px bg-line my-1" />
              <MenuButton icon={LogOut} onClick={() => { setMenu(false); dispatch({ type: "logout" }); router.replace("/login"); }}>
                Log out
              </MenuButton>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.button onClick={() => setMenu((m) => !m)} whileTap={{ scale: 0.98 }}
          aria-label={collapsed ? `Account menu, ${me.name}` : undefined} aria-expanded={menu}
          className={cn("group relative flex items-center gap-2.5 rounded-lg cursor-pointer focus-ring text-left transition-colors duration-[120ms]",
            collapsed ? "size-9 justify-center hover:bg-black/[0.04]" : "w-full px-2 py-1.5 hover:bg-black/[0.04]")}>
          <Avatar src={me.avatar} name={me.name} size={28} />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-ink leading-tight truncate">{me.name}</span>
              <span className="block text-[11px] text-ink-2 truncate">{me.email}</span>
            </span>
          )}
          {collapsed && !menu && <RailTip>{me.name}</RailTip>}
        </motion.button>
      </div>
    </motion.aside>
  );
}

function Section({ label, collapsed, children }: { label: string; collapsed: boolean; children: React.ReactNode }) {
  return (
    <div className={collapsed ? "px-2.5 pb-2" : "px-3 pt-3 pb-2"}>
      {collapsed
        ? <div className="h-px bg-black/[0.08] mx-1.5 mb-2.5" />
        : <p className="text-[12px] text-ink-2 font-medium px-2.5 mb-1.5 whitespace-nowrap">{label}</p>}
      <nav aria-label={label} className={cn("flex flex-col", collapsed ? "gap-1" : "gap-0.5")}>{children}</nav>
    </div>
  );
}

/** Label beside a rail button on hover and keyboard focus. The button's aria-label carries the name, so this stays hidden from it. */
function RailTip({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 -translate-y-1/2 z-30 flex items-center h-7 px-2.5 rounded-md bg-ink text-white text-[12px] font-medium whitespace-nowrap shadow-overlay opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100 group-focus-visible:opacity-100">
      {children}
    </span>
  );
}

function NavItem({ item, active, collapsed, group }: { item: Item; active: boolean; collapsed: boolean; group: string }) {
  const I = item.icon;
  const inner = (
    <>
      {active && <motion.span layoutId={`nav-active-${group}`} transition={T.spring} className="absolute inset-0 rounded-lg bg-white shadow-raised" />}
      <I size={collapsed ? 18 : 16} strokeWidth={1.75} className="relative shrink-0" />
      {!collapsed && <span className="relative whitespace-nowrap">{item.label}</span>}
      {!!item.badge && (
        <span
          className={cn("tnum grid place-items-center rounded-full",
            collapsed ? "absolute -top-1 -right-1 min-w-4 h-4 px-1 text-[10px] font-semibold ring-2 ring-canvas" : "relative ml-auto min-w-[20px] h-[18px] px-1.5 text-[11px] font-medium",
            item.badgeTone === "warn" ? "bg-warn-soft text-warn-text" : "bg-brand-100 text-brand-600")}>
          {item.badge}
        </span>
      )}
      {collapsed && <RailTip>{item.label}</RailTip>}
    </>
  );
  const name = collapsed ? (item.badge ? `${item.label}, ${item.badge}` : item.label) : undefined;
  const cls = cn("group relative flex items-center gap-2.5 rounded-lg text-[14px] focus-ring", collapsed ? "size-9 justify-center" : "h-8 px-2.5",
    "transition-colors duration-[120ms] ease-ariarian", active ? "text-ink font-medium" : "text-ink-2 hover:bg-black/[0.04] hover:text-ink");
  return item.onClick ? (
    <button onClick={item.onClick} className={cn(cls, "cursor-pointer text-left")} aria-label={name}>{inner}</button>
  ) : (
    <Link href={item.href} className={cls} aria-label={name} aria-current={active ? "page" : undefined}>{inner}</Link>
  );
}

function MenuButton({ icon: I, children, onClick }: { icon: LucideIcon; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-2.5 px-2.5 min-h-8 py-1.5 rounded-lg text-[13px] text-ink hover:bg-tint cursor-pointer text-left focus-ring transition-colors duration-[120ms]">
      <I size={15} strokeWidth={1.75} className="text-ink-2 shrink-0" />{children}
    </button>
  );
}
