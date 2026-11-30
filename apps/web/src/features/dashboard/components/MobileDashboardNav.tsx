"use client";

import { LogOut, Menu } from "lucide-react";
import { signOut } from "next-auth/react";
import { useState } from "react";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ROUTES } from "@/config/routes";

import { accountInitials, type DashboardUser } from "./AccountMenu";
import { DashboardNavLinks } from "./DashboardNavLinks";

interface MobileDashboardNavProps {
  user: DashboardUser;
}

export function MobileDashboardNav({ user }: MobileDashboardNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/90 px-3 backdrop-blur-md md:hidden">
      <BrandLogo href={ROUTES.dashboard.root} size="sm" />
      <div className="flex items-center gap-0.5">
        <ThemeToggle className="size-11" />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label="Open navigation menu"
            >
              <Menu className="!size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className="flex h-full w-[min(20rem,88vw)] max-w-none flex-col gap-0 border-l bg-sidebar p-0 sm:max-w-none"
          >
            <SheetHeader className="h-14 justify-center px-4 pr-14">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <BrandLogo size="sm" />
            </SheetHeader>
            <nav className="flex-1 overflow-y-auto px-3 pt-2" aria-label="Primary">
              <DashboardNavLinks
                variant="mobile"
                onNavigate={() => setOpen(false)}
              />
            </nav>
            <div className="space-y-1 border-t border-sidebar-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center gap-2.5 px-2 py-1.5">
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">
                    {accountInitials(user)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {user.name ?? "Account"}
                  </p>
                  {user.email ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button
                variant="ghost"
                className="h-11 w-full justify-start"
                onClick={() => signOut({ callbackUrl: ROUTES.login })}
              >
                <LogOut />
                Sign out
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
