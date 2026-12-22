"use client";

import { Suspense } from "react";
import { LayoutGrid } from "lucide-react";
import { useStore } from "@/lib/store";
import { AS_OF } from "@/lib/types";
import { longDate } from "@/lib/format";
import { Page } from "@/components/shell/topbar";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardActions } from "@/components/dashboard/customize";

export default function DashboardPage() {
  const { me } = useStore();
  return (
    <Page crumb="Dashboard" icon={LayoutGrid} canvas title={`Hello, ${me.name.split(" ")[0]}`} sub={longDate(AS_OF)} actions={<DashboardActions />}>
      <Suspense>
        <Dashboard />
      </Suspense>
    </Page>
  );
}
