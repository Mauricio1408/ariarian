"use client";

import { motion } from "motion/react";
import { Bell, Menu, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { T } from "@/components/ui/motion";
import { useShell } from "./shell-context";

/** The bar names the page; `actions` (the dashboard) sit beside the notification and settings buttons. */
interface BarProps { crumb: string; icon: LucideIcon; actions?: React.ReactNode }

export function Topbar({ crumb, icon: I, actions }: BarProps) {
  const { setNotificationsOpen, openSettings, setMenuOpen } = useShell();
  const { state } = useStore();
  const unread = state.notifications.some((n) => !n.read);
  return (
    <header className={cn("flex items-center gap-3 px-4 md:px-6 border-b border-line no-print", actions ? "min-h-16 py-2.5 flex-wrap gap-y-2 md:py-0 md:h-16 md:flex-nowrap" : "h-14")}>
      <span className="md:hidden -ml-1.5 -mr-2"><TopIcon label="Open menu" onClick={() => setMenuOpen(true)} icon={Menu} /></span>
      <p className="flex items-center gap-2 text-[14px] font-medium text-ink">
        <I size={16} strokeWidth={1.75} className="text-ink-2" /> {crumb}
      </p>
      {actions && <div className="order-last w-full flex items-center gap-2 md:order-none md:w-auto md:ml-auto">{actions}</div>}
      <div className={cn("flex items-center gap-1 ml-auto", actions && "md:ml-0")}>
        <TopIcon label="Notifications" onClick={() => setNotificationsOpen(true)} icon={Bell} dot={unread} />
        <TopIcon label="Settings" onClick={() => openSettings("Profile")} icon={Settings} />
      </div>
    </header>
  );
}

function TopIcon({ icon: I, label, onClick, dot }: { icon: LucideIcon; label: string; onClick: () => void; dot?: boolean }) {
  return (
    <motion.button type="button" aria-label={label} title={label} onClick={onClick} whileTap={{ scale: 0.94 }} transition={T.hover}
      className="relative grid place-items-center size-8 rounded-lg text-ink-2 hover:text-ink hover:bg-tint transition-colors duration-[120ms] cursor-pointer focus-ring">
      <I size={18} strokeWidth={1.75} />
      {dot && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-bad-chart ring-2 ring-white" />}
    </motion.button>
  );
}

/** Page frame — topbar + an entry animation for the content (240ms page dissolve). */
export function Page({ children, className, ...bar }: BarProps & { children: React.ReactNode; className?: string }) {
  return (
    <>
      <Topbar {...bar} />
      <motion.main initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={T.page}
        className={cn("px-4 md:px-6 pt-6 pb-16", className)}>
        {children}
      </motion.main>
    </>
  );
}

export function PageTitle({ title, sub, right }: { title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-6 mb-6">
      <div className="min-w-0">
        <h1 className="t-h3 text-ink">{title}</h1>
        {sub && <p className="t-b2 text-ink-2 mt-1">{sub}</p>}
      </div>
      {right && <div className="sm:ml-auto sm:pt-1 shrink-0">{right}</div>}
    </div>
  );
}
