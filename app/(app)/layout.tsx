"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Sidebar } from "@/components/shell/sidebar";
import { ShellProvider } from "@/components/shell/shell-context";
import { NotificationsPanel } from "@/components/shell/notifications";
import { SettingsModal } from "@/components/shell/settings-modal";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { state, hydrated } = useStore();
  const router = useRouter();
  // The physical count is a field flow: on phones it runs full-screen without the sidebar.
  const path = usePathname();
  const field = path.startsWith("/physical-count");
  // The prototype starts at sign-in: no session → /login.
  useEffect(() => { if (hydrated && !state.session) router.replace("/login"); }, [hydrated, state.session, router]);
  if (!hydrated || !state.session) return <div className="min-h-screen bg-page" />;

  return (
    <ShellProvider>
      <div className="flex min-h-screen bg-canvas">
        <div className={field ? "hidden md:flex" : "contents"}><Sidebar /></div>
        {/* One inset white panel on the gray canvas (restyle 2026-12). The dashboard's cards sit straight on the canvas. */}
        <div className="flex-1 min-w-0 md:py-2 md:pr-2">
          <div className={cn("min-h-full md:min-h-[calc(100vh-16px)]", path !== "/" && "bg-panel md:rounded-[var(--radius-panel)] md:shadow-panel")}>{children}</div>
        </div>
      </div>
      <NotificationsPanel />
      <SettingsModal />
    </ShellProvider>
  );
}
