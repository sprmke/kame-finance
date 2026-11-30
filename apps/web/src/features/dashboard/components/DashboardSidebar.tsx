"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { ROUTES } from "@/config/routes";

import { AccountMenu, type DashboardUser } from "./AccountMenu";
import { DashboardNavLinks } from "./DashboardNavLinks";

interface DashboardSidebarProps {
  user: DashboardUser;
}

export function DashboardSidebar({ user }: DashboardSidebarProps) {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-sidebar-border bg-sidebar md:block">
      <div className="sticky top-0 flex h-screen flex-col">
      <div className="flex h-14 items-center px-4">
        <BrandLogo href={ROUTES.dashboard.root} size="sm" />
      </div>

      <nav
        className="flex-1 overflow-y-auto px-3 pt-3 scrollbar-thin"
        aria-label="Primary"
      >
        <DashboardNavLinks variant="sidebar" groups={["home", "billing"]} />
      </nav>

      <div className="space-y-2 px-3 pb-3">
        <DashboardNavLinks variant="sidebar" groups={["account"]} />
        <div className="border-t border-sidebar-border pt-2">
          <AccountMenu user={user} layout="row" />
        </div>
      </div>
      </div>
    </aside>
  );
}
