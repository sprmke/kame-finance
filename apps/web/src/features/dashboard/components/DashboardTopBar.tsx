"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";

import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { DASHBOARD_NAV, ROUTES } from "@/config/routes";

import { AccountMenu, type DashboardUser } from "./AccountMenu";
import { isDashboardNavActive } from "./DashboardNavLinks";

type Crumb = { label: string; href?: string };

function buildCrumbs(pathname: string): Crumb[] {
  const section = [...DASHBOARD_NAV]
    .reverse()
    .find((item) => isDashboardNavActive(pathname, item.href));
  if (!section) return [];

  const crumbs: Crumb[] = [{ label: section.title, href: section.href }];
  if (section.href === ROUTES.dashboard.soa) {
    const [periodId, statementId] = pathname
      .slice(ROUTES.dashboard.soa.length)
      .split("/")
      .filter(Boolean);
    if (periodId) {
      crumbs.push({
        label: "Run",
        href: statementId ? ROUTES.dashboard.soaPeriod(periodId) : undefined,
      });
    }
    if (statementId) crumbs.push({ label: "Statement" });
  }
  // Page titles already live in the content header — only keep nested trails.
  if (crumbs.length < 2) return [];
  const last = crumbs[crumbs.length - 1];
  if (last) last.href = undefined;
  return crumbs;
}

export function DashboardTopBar({ user }: { user: DashboardUser }) {
  const pathname = usePathname();
  const crumbs = buildCrumbs(pathname);

  return (
    <header className="sticky top-0 z-30 hidden h-14 shrink-0 items-center justify-between gap-4 border-b bg-background/85 px-6 backdrop-blur-md md:flex lg:px-8">
      <div className="min-w-0 flex-1">
        {crumbs.length > 0 ? (
          <nav aria-label="Breadcrumb">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
              {crumbs.map((crumb, index) => (
                <li
                  key={`${crumb.label}-${index}`}
                  className="flex min-w-0 items-center gap-1.5"
                >
                  {index > 0 ? (
                    <ChevronRight
                      className="size-3.5 shrink-0 text-quiet"
                      aria-hidden
                    />
                  ) : null}
                  {crumb.href ? (
                    <Link
                      href={crumb.href as Route}
                      className="truncate text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      className="truncate font-medium text-foreground"
                      aria-current="page"
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <AccountMenu user={user} />
      </div>
    </header>
  );
}
