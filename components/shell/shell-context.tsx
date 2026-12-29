"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { useMedia } from "@/lib/use-media";

export type SettingsTab = "Profile" | "Preferences" | "Notifications" | "Security" | "General" | "Asset categories" | "Members & roles";

interface Shell {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  /** The slide-out navigation on phones. */
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
  notificationsOpen: boolean;
  setNotificationsOpen: (v: boolean) => void;
  settingsTab: SettingsTab | null;
  openSettings: (t?: SettingsTab | null) => void;
}

const C = createContext<Shell | null>(null);

export function ShellProvider({ children }: { children: React.ReactNode }) {
  // Below 1280px the sidebar starts as the icon rail so pages keep their room; the toggle overrides that.
  const narrow = useMedia("(max-width: 1279px)");
  const [override, setCollapsed] = useState<boolean | null>(null);
  const collapsed = override ?? narrow;
  const phone = useMedia("(max-width: 767px)");
  const [menu, setMenuOpen] = useState(false);
  const menuOpen = menu && phone;
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);
  const v = useMemo(() => ({
    collapsed, setCollapsed, menuOpen, setMenuOpen, notificationsOpen, setNotificationsOpen, settingsTab,
    openSettings: (t: SettingsTab | null = "Profile") => setSettingsTab(t),
  }), [collapsed, menuOpen, notificationsOpen, settingsTab]);
  return <C.Provider value={v}>{children}</C.Provider>;
}

export function useShell() {
  const c = useContext(C);
  if (!c) throw new Error("useShell outside ShellProvider");
  return c;
}
