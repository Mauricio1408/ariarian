"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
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
      <div data-app-shell className="flex min-h-screen bg-panel">
        <div className={field ? "hidden md:flex" : "contents"}><Sidebar /></div>
        {/* White page, edge to edge. The gray sidebar and its divider line set the navigation apart. */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
      <NotificationsPanel />
      <SettingsModal />
    </ShellProvider>
  );
}
