import { type ReactNode } from "react";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { BrandRibbon } from "@/components/brand/BrandRibbon";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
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
    <main className="relative isolate grid min-h-screen bg-background lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden border-r bg-muted lg:flex lg:flex-col dark:bg-background">
        <BrandRibbon
          fade="none"
          className="inset-0 h-full w-full opacity-90 dark:opacity-75"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-muted via-muted/50 to-transparent dark:from-background dark:via-background/45"
          aria-hidden
        />
        <div className="relative z-10 flex h-full flex-col p-10 xl:p-12">
          <BrandLogo href={ROUTES.home} size="md" />
          <div className="flex flex-1 items-end">
            <p className="max-w-md text-[40px] font-light leading-[1.08] tracking-[-0.025em]">
              <span className="text-foreground">Never miss a due date.</span>{" "}
              <span className="text-muted-foreground">
                Credit cards on autopilot.
              </span>
            </p>
          </div>
        </div>
      </aside>

      <section className="relative flex min-h-screen flex-col">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden lg:hidden"
          aria-hidden
        >
          <BrandRibbon
            fade="bloom"
            className="-left-[20%] -top-[60%] h-[280px] w-[140%] opacity-70 dark:opacity-50"
          />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
        </div>

        <header className="relative z-10 flex h-16 items-center justify-between px-6 sm:h-[72px] sm:px-8 lg:px-10">
          <div className="flex lg:invisible">
            <BrandLogo href={ROUTES.home} size="md" />
          </div>
          <ThemeToggle className="ml-auto text-foreground" />
        </header>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-12 sm:px-8 lg:px-10">
          <div className="w-full max-w-[380px] overflow-hidden rounded-lg border bg-card p-8 shadow-lg sm:p-10">
            <div className="mb-8 h-1 w-12 rounded-full bg-accent-edge" aria-hidden />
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
      </section>
    </main>
  );
}
