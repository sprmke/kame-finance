import { Bell, Check, CreditCard, FileText, LayoutDashboard, Receipt } from "lucide-react";

import { cn } from "@/lib/utils/cn";

const CARDS = [
  { name: "BPI Gold", last4: "4412", amount: "18,728.65", status: "Paid", tone: "success", color: "#533afd" },
  { name: "UB Rewards", last4: "5567", amount: "34,766.30", status: "Due in 3d", tone: "warning", color: "#ff6118" },
  { name: "Metrobank Titanium", last4: "8890", amount: "21,409.00", status: "SOA missing", tone: "orange", color: "#f44bcc" },
  { name: "RCBC Flex", last4: "2203", amount: "11,172.30", status: "Paid", tone: "success", color: "#00b261" },
] as const;

const TONES = {
  success: "bg-tone-success-bg text-tone-success-fg",
  warning: "bg-tone-warning-bg text-tone-warning-fg",
  orange: "bg-tone-orange-bg text-tone-orange-fg",
} as const;

const NAV = [LayoutDashboard, CreditCard, FileText, Bell, Receipt];

/** Static, decorative rendering of the dashboard for the marketing hero. */
export function HeroProductMock({ className }: { className?: string }) {
  return (
    <div className={cn("relative select-none", className)} aria-hidden>
      <div className="overflow-hidden rounded-lg border border-white/60 bg-white shadow-float dark:border-navy-800 dark:bg-navy-975">
        <div className="flex">
          <div className="hidden w-12 shrink-0 flex-col items-center gap-3 border-r bg-muted py-4 sm:flex">
            <div className="mb-2 size-6 rounded-sm bg-primary" />
            {NAV.map((Icon, index) => (
              <div
                key={index}
                className={cn(
                  "flex size-7 items-center justify-center rounded-sm text-quiet",
                  index === 0 && "bg-card text-primary shadow-xs",
                )}
              >
                <Icon className="size-3.5" />
              </div>
            ))}
          </div>
          <div className="min-w-0 flex-1 p-5">
            <div className="flex items-center justify-between">
              <p className="text-heading-sm text-foreground">November 2026</p>
              <span className="rounded-sm bg-primary px-2.5 py-1 text-[11px] font-medium text-white">
                Run SOA
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-md border bg-border">
              {[
                ["Outstanding", "53,494.95"],
                ["Minimum due", "4,303.82"],
                ["Paid", "32,581.30"],
              ].map(([label, value]) => (
                <div key={label} className="bg-card px-3 py-2.5">
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p className="num mt-1 text-[15px] font-light text-foreground">₱{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 overflow-hidden rounded-md border">
              {CARDS.map((card) => (
                <div
                  key={card.last4}
                  className="flex items-center gap-3 border-b px-3 py-2.5 last:border-0"
                >
                  <span className="h-6 w-1 shrink-0 rounded-full" style={{ backgroundColor: card.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium text-foreground">{card.name}</p>
                    <p className="text-[10px] text-muted-foreground">•••• {card.last4}</p>
                  </div>
                  <p className="num text-[12px] text-foreground">₱{card.amount}</p>
                  <span className={cn("rounded-xs px-1.5 py-0.5 text-[10px] font-medium", TONES[card.tone])}>
                    {card.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-8 -left-6 w-64 rounded-md border bg-card p-3.5 shadow-lg sm:-left-10">
        <div className="flex items-start gap-2.5">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-[#229ed9] text-white">
            <Bell className="size-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-foreground">UB Rewards due in 3 days</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">₱34,766.30 · minimum ₱1,738.32</p>
          </div>
        </div>
      </div>

      <div className="absolute -right-4 -top-6 hidden items-center gap-2 rounded-full border bg-card py-1.5 pl-1.5 pr-3 shadow-md sm:flex">
        <span className="flex size-5 items-center justify-center rounded-full bg-success text-white">
          <Check className="size-3" />
        </span>
        <span className="text-[12px] font-medium text-foreground">Receipt verified</span>
      </div>
    </div>
  );
}
