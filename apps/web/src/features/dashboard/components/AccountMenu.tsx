"use client";

import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { signOut } from "next-auth/react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils/cn";

export interface DashboardUser {
  email?: string | null;
  name?: string | null;
}

export function accountInitials(user: DashboardUser) {
  return (
    user.name?.slice(0, 2).toUpperCase() ??
    user.email?.slice(0, 2).toUpperCase() ??
    "KO"
  );
}

interface AccountMenuProps {
  user: DashboardUser;
  /** `row` shows name + email beside the avatar (sidebar footer). */
  layout?: "avatar" | "row";
  className?: string;
}

export function AccountMenu({
  user,
  layout = "avatar",
  className,
}: AccountMenuProps) {
  const initials = accountInitials(user);
  const label = user.name ?? "Account";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex items-center gap-2.5 rounded-sm text-left outline-none max-lg:min-h-11 max-lg:min-w-11 transition-colors focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]",
          layout === "row"
            ? "w-full px-2 py-1.5 hover:bg-sidebar-accent/70"
            : "p-0.5 hover:opacity-90",
          className,
        )}
        aria-label="Account menu"
      >
        <Avatar className="size-7">
          <AvatarFallback className="text-[11px]">{initials}</AvatarFallback>
        </Avatar>
        {layout === "row" ? (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-foreground">
                {label}
              </span>
              {user.email ? (
                <span className="block truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              ) : null}
            </span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-quiet" />
          </>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={layout === "row" ? "start" : "end"}
        side={layout === "row" ? "top" : "bottom"}
        className="w-60"
      >
        <div className="px-2 py-2">
          <p className="truncate text-sm font-medium">{label}</p>
          {user.email ? (
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={ROUTES.dashboard.settings}>
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => signOut({ callbackUrl: ROUTES.login })}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
