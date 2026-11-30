import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

const NAV = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Security", href: "#security" },
] as const;

export function MarketingHeader() {
  return (
    <header className="relative z-20">
      <div className="container flex h-[72px] items-center justify-between gap-6">
        <BrandLogo href={ROUTES.home} size="md" />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[15px] text-foreground/90 transition-colors duration-300 ease-stripe hover:text-primary"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle className="text-foreground" />
          <Button
            variant="outline"
            asChild
            className="hidden border-border bg-background text-[15px] text-foreground hover:bg-muted hover:text-foreground sm:inline-flex"
          >
            <Link href={ROUTES.login}>Sign in</Link>
          </Button>
          <Button asChild className="group text-[15px]">
            <Link href={ROUTES.login}>
              Get started
              <ArrowRight className="transition-transform duration-240 ease-stripe group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
