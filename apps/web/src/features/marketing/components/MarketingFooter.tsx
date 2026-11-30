import Link from "next/link";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { ROUTES } from "@/config/routes";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Credit cards", href: "#product" },
      { label: "Reminders", href: "#product" },
      { label: "Receipts", href: "#product" },
      { label: "Automations", href: "#product" },
    ],
  },
  {
    title: "Platform",
    links: [
      { label: "How it works", href: "#how-it-works" },
      { label: "Security", href: "#security" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: ROUTES.login },
      { label: "Get started", href: ROUTES.login },
    ],
  },
] as const;

export function MarketingFooter() {
  return (
    <footer className="border-t bg-muted">
      <div className="container">
        <div className="grid grid-cols-2 border-x border-dashed border-border-strong md:grid-cols-4">
          <div className="col-span-2 border-b border-dashed border-border-strong px-6 py-10 md:col-span-1 md:border-b-0 md:border-r">
            <BrandLogo size="sm" />
          </div>
          {COLUMNS.map((column, index) => (
            <div
              key={column.title}
              className={
                index < COLUMNS.length - 1
                  ? "border-r border-dashed border-border-strong px-6 py-10"
                  : "px-6 py-10"
              }
            >
              <h3 className="text-sm font-normal text-foreground">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith("#") ? (
                      <a
                        href={link.href}
                        className="text-sm font-light text-soft transition-colors hover:text-primary"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href as typeof ROUTES.login}
                        className="text-sm font-light text-soft transition-colors hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-x border-t border-dashed border-border-strong px-6 py-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} Kame Finance</span>
          <span>Asia/Manila · PHP</span>
        </div>
      </div>
    </footer>
  );
}
