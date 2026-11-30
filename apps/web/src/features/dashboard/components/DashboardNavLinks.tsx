"use client";

import {
  Bell,
  CreditCard,
  FileText,
  LayoutDashboard,
  Loader2,
  Receipt,
  Settings,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

import {
  DASHBOARD_NAV,
  DASHBOARD_NAV_GROUPS,
  ROUTES,
  type DashboardNavGroup,
} from "@/config/routes";
import { useNavDataPrefetch } from "@/hooks/use-nav-data-prefetch";
import { cn } from "@/lib/utils/cn";

const ICONS: Record<(typeof DASHBOARD_NAV)[number]["icon"], LucideIcon> = {
  LayoutDashboard,
  CreditCard,
  FileText,
  Bell,
  Receipt,
  Settings,
};

export function isDashboardNavActive(pathname: string, href: string) {
  return (
    pathname === href ||
    (href !== ROUTES.dashboard.root && pathname.startsWith(`${href}/`)) ||
    (href === ROUTES.dashboard.root && pathname === ROUTES.dashboard.root)
  );
}

interface DashboardNavLinksProps {
  variant: "sidebar" | "mobile";
  onNavigate?: () => void;
  /** Limit to some groups (e.g. render `account` pinned at the bottom). */
  groups?: readonly DashboardNavGroup[];
}

type NavItem = (typeof DASHBOARD_NAV)[number];

function DashboardNavLinkContent({
  item,
  iconClassName,
}: {
  item: NavItem;
  iconClassName: string;
}) {
  const { pending } = useLinkStatus();
  const Icon = ICONS[item.icon];

  return (
    <>
      {pending ? (
        <Loader2
          className={cn(iconClassName, "shrink-0 animate-spin")}
          aria-hidden
        />
      ) : (
        <Icon className={cn(iconClassName, "shrink-0")} aria-hidden />
      )}
      <span className={cn("truncate", pending && "opacity-80")}>
        {item.title}
      </span>
    </>
  );
}

const ALL_GROUPS = Object.keys(DASHBOARD_NAV_GROUPS) as DashboardNavGroup[];

export function DashboardNavLinks({
  variant,
  onNavigate,
  groups = ALL_GROUPS,
}: DashboardNavLinksProps) {
  const pathname = usePathname();
  const isSidebar = variant === "sidebar";
  const prefetchNavData = useNavDataPrefetch();

  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const items = DASHBOARD_NAV.filter((item) => item.group === group);
        if (items.length === 0) return null;
        const label = DASHBOARD_NAV_GROUPS[group];

        return (
          <div key={group} className="space-y-0.5">
            {label ? (
              <p
                className={cn(
                  "px-2.5 pb-1.5 text-eyebrow uppercase text-quiet",
                  !isSidebar && "px-3",
                )}
              >
                {label}
              </p>
            ) : null}
            {items.map((item) => {
              const active = isDashboardNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={onNavigate}
                  onMouseEnter={() => prefetchNavData(item.href)}
                  onFocus={() => prefetchNavData(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-sm font-medium outline-none transition-[color,background-color,box-shadow] duration-240 ease-stripe touch-manipulation focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]",
                    isSidebar ? "h-8 px-2.5 text-sm" : "h-11 px-3 text-[15px]",
                    active
                      ? "bg-sidebar-accent text-primary shadow-xs dark:text-accent-foreground"
                      : "text-soft hover:bg-sidebar-accent/70 hover:text-foreground",
                  )}
                >
                  <DashboardNavLinkContent
                    item={item}
                    iconClassName={cn(
                      "size-4",
                      active
                        ? "text-primary dark:text-accent-foreground"
                        : "text-quiet group-hover:text-soft",
                    )}
                  />
                </Link>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
