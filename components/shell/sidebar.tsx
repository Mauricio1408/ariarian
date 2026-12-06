"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Bell, Box, ClipboardCheck, Clock, Coins, LayoutGrid, LogOut, PanelLeft, PanelLeftOpen, RotateCcw, ScanLine, Settings, User, UserRound, Inbox, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { openOrders } from "@/lib/selectors";
import { Avatar } from "@/components/ui/primitives";
import { T } from "@/components/ui/motion";
import { useShell } from "./shell-context";

interface Item { href: string; label: string; icon: LucideIcon; badge?: number; badgeTone?: "warn" | "brand"; match?: (p: string) => boolean; onClick?: () => void }

export function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const { state, me, dispatch, toast } = useStore();
  const { collapsed, setCollapsed, setNotificationsOpen, openSettings, notificationsOpen, settingsTab } = useShell();
  const [menu, setMenu] = useState(false);

  // Sidebar Button.md — the Maintenance badge counts work orders awaiting triage.
  const triage = openOrders(state).filter((w) => w.stage === "reported").length;
  const unread = state.notifications.filter((n) => !n.read).length;

  const main: Item[] = [
    { href: "/", label: "Dashboard", icon: LayoutGrid, match: (p) => p === "/" },
    { href: "/assets", label: "Asset Inventory", icon: Box },
    { href: "/physical-count", label: "Physical Count", icon: ScanLine },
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
      animate={{ width: collapsed ? 160 : 248 }}
      transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
      className="sticky top-0 h-screen shrink-0 bg-canvas flex flex-col z-20 no-print"
    >
      {/* Brand — collapsed (Figma Sidebar · State=Compressed 121:788): the logo doubles as the expand control */}
      <div className={cn("h-14 flex items-center shrink-0", collapsed ? "justify-center" : "px-4 gap-2.5")}>
        {collapsed ? (
          <button onClick={() => setCollapsed(false)} aria-label="Expand sidebar" title="Expand sidebar"
            className="group relative grid place-items-center size-8 rounded-lg bg-brand-100 cursor-pointer focus-ring">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo.svg" alt="" width={18} height={18} className="transition-opacity duration-[120ms] group-hover:opacity-0 group-focus-visible:opacity-0" />
            <PanelLeftOpen size={16} strokeWidth={1.75} className="absolute text-ink opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100 group-focus-visible:opacity-100" />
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
      <div className="relative px-3 pb-3 pt-2">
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
              <MenuButton icon={ClipboardCheck} onClick={() => { setMenu(false); router.push("/physical-count?step=complete"); }}>
                Jump to physical count review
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
          className={cn("flex items-center gap-2.5 rounded-lg cursor-pointer focus-ring text-left transition-colors duration-[120ms]",
            collapsed ? "mx-auto p-1.5 justify-center hover:bg-black/[0.04]" : "w-full px-2 py-1.5 hover:bg-black/[0.04]")}>
          <Avatar src={me.avatar} name={me.name} size={28} />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-ink leading-tight truncate">{me.name}</span>
              <span className="block text-[11px] text-ink-2 truncate">{me.email}</span>
            </span>
          )}
        </motion.button>
      </div>
    </motion.aside>
  );
}

function Section({ label, collapsed, children }: { label: string; collapsed: boolean; children: React.ReactNode }) {
  return (
    <div className="px-3 pt-3 pb-2">
      <p className={cn("text-[12px] text-ink-2 font-medium px-2.5 mb-1.5 whitespace-nowrap", collapsed && "text-center px-0")}>{label}</p>
      <nav className="flex flex-col gap-0.5">{children}</nav>
    </div>
  );
}

function NavItem({ item, active, collapsed, group }: { item: Item; active: boolean; collapsed: boolean; group: string }) {
  const I = item.icon;
  const inner = (
    <>
      {active && <motion.span layoutId={`nav-active-${group}`} transition={T.spring} className="absolute inset-0 rounded-lg bg-white shadow-raised" />}
      <I size={16} strokeWidth={1.75} className="relative shrink-0" />
      {!collapsed && <span className="relative whitespace-nowrap">{item.label}</span>}
      {!!item.badge && (
        <span
          className={cn("relative tnum grid place-items-center rounded-full text-[11px] font-medium",
            collapsed ? "absolute top-0.5 right-[48px] min-w-[16px] h-[16px] px-1 text-[10px]" : "ml-auto min-w-[20px] h-[18px] px-1.5",
            item.badgeTone === "warn" ? "bg-warn-soft text-warn-text" : "bg-brand-100 text-brand-600")}>
          {item.badge}
        </span>
      )}
    </>
  );
  const cls = cn("group relative flex items-center gap-2.5 h-8 rounded-lg px-2.5 text-[14px] focus-ring",
    "transition-colors duration-[120ms] ease-ariarian", active ? "text-ink font-medium" : "text-ink-2 hover:bg-black/[0.04] hover:text-ink", collapsed && "justify-center px-0");
  return item.onClick ? (
    <button onClick={item.onClick} className={cn(cls, "cursor-pointer text-left")} title={collapsed ? item.label : undefined}>{inner}</button>
  ) : (
    <Link href={item.href} className={cls} title={collapsed ? item.label : undefined}>{inner}</Link>
  );
}

function MenuButton({ icon: I, children, onClick }: { icon: LucideIcon; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-2.5 px-2.5 min-h-8 py-1.5 rounded-lg text-[13px] text-ink hover:bg-tint cursor-pointer text-left focus-ring transition-colors duration-[120ms]">
      <I size={15} strokeWidth={1.75} className="text-ink-2 shrink-0" />{children}
    </button>
  );
}
