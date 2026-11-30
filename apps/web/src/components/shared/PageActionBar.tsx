"use client";

import { MoreHorizontal } from "lucide-react";
import { type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/cn";

export type PageActionBarItem = {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
};

interface PageActionBarProps {
  /** The one action that stays visible. */
  primary: ReactNode;
  /** Extra actions shown in a More (⋯) menu. */
  secondary?: PageActionBarItem[];
  className?: string;
}

export function PageActionBar({
  primary,
  secondary,
  className,
}: PageActionBarProps) {
  const items = secondary?.filter(Boolean) ?? [];
  const hasSecondary = items.length > 0;

  return (
    <div
      className={cn(
        "flex w-full min-w-0 items-center justify-end gap-2 sm:w-auto",
        className,
      )}
    >
      {hasSecondary ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 shrink-0 lg:size-9"
              aria-label="More actions"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                disabled={item.disabled}
                onSelect={() => {
                  item.onSelect();
                }}
              >
                {item.icon}
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <div className="min-w-0 [&_a]:h-11 lg:[&_a]:h-9 [&_button]:h-11 lg:[&_button]:h-9">
        {primary}
      </div>
    </div>
  );
}
