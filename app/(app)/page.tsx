"use client";

import { Suspense } from "react";
import { LayoutGrid } from "lucide-react";
import { useStore } from "@/lib/store";
import { overview } from "@/lib/selectors";
import { AS_OF } from "@/lib/types";
import { longDate } from "@/lib/format";
import { Page, PageTitle } from "@/components/shell/topbar";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardActions } from "@/components/dashboard/customize";

export default function DashboardPage() {
  const { state } = useStore();
  const open = overview(state).needsTriage;
  return (
    <Page crumb="Dashboard" icon={LayoutGrid} actions={<DashboardActions />}>
      <PageTitle title={`${open} ${open === 1 ? "asset needs" : "assets need"} triage today`} sub={longDate(AS_OF)} />
      <Suspense>
        <Dashboard />
      </Suspense>
    </Page>
  );
}
