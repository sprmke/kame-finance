import { ArrowUpRight, Check, FileText, Lock, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

function BentoCard({
  lead,
  rest,
  children,
  className,
}: {
  lead: string;
  rest: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-md border bg-card transition-[box-shadow,border-color] duration-300 ease-stripe hover:border-brand-100 hover:shadow-lg dark:hover:border-navy-700",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-6 p-6 pb-0 sm:p-8 sm:pb-0">
        <h3 className="max-w-md text-[19px] font-normal leading-snug tracking-[-0.01em]">
          <span className="text-foreground">{lead}</span>{" "}
          <span className="text-muted-foreground">{rest}</span>
        </h3>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-accent text-accent-foreground transition-colors duration-300 ease-stripe group-hover:bg-primary group-hover:text-white">
          <ArrowUpRight className="size-4" />
        </span>
      </div>
      <div className="relative mt-6 flex-1 px-6 pb-6 sm:px-8 sm:pb-8">{children}</div>
    </article>
  );
}

function SoaVisual() {
  const rows = [
    ["Statement date", "Nov 04, 2026"],
    ["Payment due", "Nov 24, 2026"],
    ["Total amount due", "₱18,728.65"],
    ["Minimum due", "₱936.43"],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-[120px_1fr] sm:items-center">
      <div className="relative mx-auto h-36 w-28 rounded-sm border bg-muted p-3 shadow-xs sm:mx-0">
        <FileText className="size-4 text-quiet" />
        <div className="mt-3 space-y-1.5">
          {[80, 60, 72, 44, 66, 52].map((w, i) => (
            <div key={i} className="h-1 rounded-full bg-border-strong" style={{ width: `${w}%` }} />
          ))}
        </div>
        <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-primary text-white shadow-sm">
          <Lock className="size-3" />
        </span>
      </div>
      <div className="overflow-hidden rounded-md border">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between border-b px-3.5 py-2 text-[13px] last:border-0">
            <span className="text-muted-foreground">{label}</span>
            <span className="num text-foreground">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RemindersVisual() {
  const days = [
    { day: "Nov 20", label: "4 days before", active: false },
    { day: "Nov 22", label: "2 days before", active: false },
    { day: "Nov 24", label: "Due today", active: true },
  ];
  return (
    <div className="space-y-2.5">
      {days.map((d) => (
        <div
          key={d.day}
          className={cn(
            "flex items-center justify-between rounded-md border px-3.5 py-2.5 text-[13px]",
            d.active && "border-brand-200 bg-accent dark:border-brand-800",
          )}
        >
          <span className="text-foreground">{d.day}</span>
          <span className={cn("text-muted-foreground", d.active && "font-medium text-primary")}>{d.label}</span>
        </div>
      ))}
      <div className="flex gap-2 pt-1">
        <span className="rounded-full bg-[#229ed9]/10 px-2.5 py-1 text-[11px] font-medium text-[#1b7fb0] dark:text-[#6cc7f0]">Telegram</span>
        <span className="rounded-full bg-magenta-50 px-2.5 py-1 text-[11px] font-medium text-magenta-600 dark:bg-tone-magenta-bg dark:text-tone-magenta-fg">Slack</span>
      </div>
    </div>
  );
}

function ReceiptVisual() {
  const checks = ["Amount matches due", "Card last 4 matches", "Paid before due date"];
  return (
    <div className="flex items-center gap-5">
      <div className="h-32 w-24 shrink-0 rounded-sm border bg-gradient-to-b from-muted to-card p-2.5 shadow-xs">
        <div className="mx-auto mt-1 h-2 w-10 rounded-full bg-border-strong" />
        <div className="num mt-4 text-center text-[13px] text-foreground">₱18,728.65</div>
        <div className="mx-auto mt-3 space-y-1">
          {[70, 50, 60].map((w, i) => (
            <div key={i} className="mx-auto h-1 rounded-full bg-border" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <ul className="space-y-2.5">
        {checks.map((c) => (
          <li key={c} className="flex items-center gap-2 text-[13px] text-foreground">
            <span className="flex size-4 items-center justify-center rounded-full bg-success text-white">
              <Check className="size-2.5" strokeWidth={3} />
            </span>
            {c}
          </li>
        ))}
        <li className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <Sparkles className="size-3.5 text-magenta-500" />
          AI verdict: matches
        </li>
      </ul>
    </div>
  );
}

function AutomationVisual() {
  const runs = [
    { label: "SOA check", time: "Daily · 08:00", ok: true },
    { label: "Due reminders", time: "Daily · 09:00", ok: true },
    { label: "Calendar sync", time: "On SOA run", ok: true },
  ];
  return (
    <div className="relative space-y-3 pl-5">
      <span className="absolute bottom-2 left-[7px] top-2 w-px bg-border" />
      {runs.map((r) => (
        <div key={r.label} className="relative flex items-center justify-between text-[13px]">
          <span className="absolute -left-5 top-1/2 size-3.5 -translate-y-1/2 rounded-full border-2 border-card bg-success ring-1 ring-success/30" />
          <span className="text-foreground">{r.label}</span>
          <span className="num text-muted-foreground">{r.time}</span>
        </div>
      ))}
    </div>
  );
}

export function FeatureBento() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <BentoCard
        className="lg:col-span-7"
        lead="Statements, parsed."
        rest="Fetch SOA PDFs from Gmail, unlock them and extract dues for Metrobank, BPI, RCBC and Unionbank."
      >
        <SoaVisual />
      </BentoCard>
      <BentoCard
        className="lg:col-span-5"
        lead="Reminders that land."
        rest="Daily nudges on Telegram and Slack, from four days out to payment day."
      >
        <RemindersVisual />
      </BentoCard>
      <BentoCard
        className="lg:col-span-5"
        lead="Receipts, checked."
        rest="Upload a payment receipt and AI validates it against the statement."
      >
        <ReceiptVisual />
      </BentoCard>
      <BentoCard
        className="lg:col-span-7"
        lead="Runs on schedule."
        rest="Automations check for new statements and send reminders in the background."
      >
        <AutomationVisual />
      </BentoCard>
    </div>
  );
}
