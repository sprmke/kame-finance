import { type ReactNode } from "react";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { BrandRibbon } from "@/components/brand/BrandRibbon";
import { ROUTES } from "@/config/routes";

interface AuthPageShellProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthPageShell({
  title,
  description,
  children,
  footer,
}: AuthPageShellProps) {
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-muted dark:bg-background">
      <BrandRibbon className="-left-[30%] -top-[25%] -z-10 h-[520px] w-[130%] -scale-x-100 opacity-80 sm:-left-[10%] sm:h-[640px] sm:w-[90%]" />
      <header className="container flex h-[72px] items-center">
        <BrandLogo href={ROUTES.home} size="md" />
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 pt-10 sm:items-center sm:pt-0">
        <div className="w-full max-w-[420px] rounded-lg border bg-card p-8 shadow-float sm:p-10">
          <h1 className="text-heading-md text-foreground">{title}</h1>
          {description ? (
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
          ) : null}
          <div className="mt-8">
            {children}
            {footer}
          </div>
        </div>
      </div>
    </main>
  );
}
