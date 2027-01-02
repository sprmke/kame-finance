"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  HelpCircle,
  MessageCircle,
  SkipForward,
  Slack,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/lib/api/client";
import { WORKFLOW_DONE_DISMISS_MS } from "@/lib/constants/workflow-ui";
import { computeSoaGmailPlan } from "@/lib/credit-cards/soa-gmail-plan";
import { cn } from "@/lib/utils/cn";

import { useRunSoaProgress } from "../hooks/use-run-soa-progress";
import {
  buildRunSoaProgressSteps,
  type RunSoaFormValues,
} from "../lib/run-soa-progress";
import { RunSoaProgressPanel } from "./RunSoaProgressPanel";
import { StatementMonthSelect } from "./StatementMonthSelect";

export type { RunSoaFormValues };

export type RunSoaSettled = "success" | "error" | null;

type RunSoaDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Partial<RunSoaFormValues>;
  runId?: string | null;
  onSubmit: (values: RunSoaFormValues) => void;
  isPending?: boolean;
  settled?: RunSoaSettled;
  errorMessage?: string | null;
  onRunComplete?: () => void;
  /** Shown only when the dialog was opened from Re-run. */
  showSkipExisting?: boolean;
};

const now = new Date();

const GOOGLE_CALENDAR_HINT =
  "Events are created when a card's due date is in the current month or later—including due days that already passed this month.";

function defaultValues(): RunSoaFormValues {
  return {
    mode: "single",
    fromMonth: now.getMonth() + 1,
    fromYear: now.getFullYear(),
    toMonth: now.getMonth() + 1,
    toYear: now.getFullYear(),
    monthCount: 4,
    rangeStyle: "explicit",
    notifyTelegram: false,
    notifySlack: false,
    createCalendar: false,
    skipExistingCards: false,
  };
}

function resolveSubmitValues(form: RunSoaFormValues): RunSoaFormValues {
  if (form.mode === "single") {
    return {
      ...form,
      toMonth: form.fromMonth,
      toYear: form.fromYear,
    };
  }

  if (form.rangeStyle === "rolling") {
    return {
      ...form,
      fromMonth: form.toMonth,
      fromYear: form.toYear,
    };
  }

  return form;
}

export function RunSoaDialog({
  open,
  onOpenChange,
  initial,
  runId = null,
  onSubmit,
  isPending,
  settled = null,
  errorMessage,
  onRunComplete,
  showSkipExisting = false,
}: RunSoaDialogProps) {
  const { data: integrations } = api.integrations.list.useQuery(undefined, {
    enabled: open,
  });
  const { data: cards } = api.creditCards.list.useQuery(undefined, {
    enabled: open,
  });
  const { data: googleAccounts } = api.integrations.listGoogleAccounts.useQuery(
    undefined,
    { enabled: open },
  );
  const soaGmailPlan = useMemo(
    () => computeSoaGmailPlan(cards, googleAccounts),
    [cards, googleAccounts],
  );
  const connected = new Set(integrations?.map((i) => i.provider) ?? []);
  const [form, setForm] = useState<RunSoaFormValues>(defaultValues);
  const [runningValues, setRunningValues] = useState<RunSoaFormValues | null>(
    null,
  );

  const showProgress = runningValues !== null;
  const progressValues = runningValues ?? form;
  const progressSteps = useMemo(
    () => buildRunSoaProgressSteps(progressValues),
    [progressValues],
  );
  const runFailed = settled === "error";
  const runSucceeded = settled === "success";
  const {
    steps: liveSteps,
    activeStepIndex,
    progress,
    detail,
    finished: progressFinished,
    failed: progressFailed,
  } = useRunSoaProgress(runId, progressSteps, !!isPending, settled);

  const progressFailedState = !isPending && runFailed;
  const progressFinishedState = !isPending && !runFailed && showProgress;

  useEffect(() => {
    if (!open) return;
    const providers = new Set(integrations?.map((i) => i.provider) ?? []);
    const base = { ...defaultValues(), ...initial };
    setForm({
      ...base,
      notifyTelegram: base.notifyTelegram && providers.has("telegram"),
      notifySlack: base.notifySlack && providers.has("slack"),
      createCalendar: base.createCalendar,
      skipExistingCards: showSkipExisting,
    });
  }, [open, initial, integrations, showSkipExisting]);

  useEffect(() => {
    if (!runSucceeded || isPending || !showProgress) return;

    const timer = window.setTimeout(() => {
      setRunningValues(null);
      onRunComplete?.();
    }, WORKFLOW_DONE_DISMISS_MS);

    return () => window.clearTimeout(timer);
  }, [runSucceeded, isPending, showProgress, onRunComplete]);

  useEffect(() => {
    if (!open) {
      setRunningValues(null);
    }
  }, [open]);

  function patch<K extends keyof RunSoaFormValues>(
    key: K,
    value: RunSoaFormValues[K],
  ) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSubmit() {
    const values = resolveSubmitValues(form);
    setRunningValues(values);
    onSubmit(values);
  }

  function handleOpenChange(next: boolean) {
    if (!next && isPending) return;
    if (!next && runSucceeded && showProgress) return;
    if (!next) {
      setRunningValues(null);
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-lg"
        onPointerDownOutside={(e) => {
          if (isPending || (runSucceeded && showProgress)) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (isPending || (runSucceeded && showProgress)) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {showProgress
              ? "Running SOA"
              : showSkipExisting
                ? "Re-run SOA"
                : "Run SOA"}
          </DialogTitle>
        </DialogHeader>

        {showProgress ? (
          <>
            <RunSoaProgressPanel
              steps={liveSteps}
              activeStepIndex={activeStepIndex}
              progress={progressFinishedState ? 100 : progress}
              finished={progressFinishedState || progressFinished}
              failed={progressFailedState || progressFailed}
              errorMessage={errorMessage}
              detail={detail}
            />
            {progressFailedState && (
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setRunningValues(null);
                    onOpenChange(false);
                  }}
                >
                  Close
                </Button>
              </DialogFooter>
            )}
          </>
        ) : (
          <div className="space-y-5">
            {soaGmailPlan.activeCardCount > 0 ? (
              <p className="text-sm text-muted-foreground">
                {soaGmailPlan.activeCardCount} active card
                {soaGmailPlan.activeCardCount === 1 ? "" : "s"}
                {soaGmailPlan.inboxCount > 0
                  ? ` · ${soaGmailPlan.inboxCount} Gmail inbox${soaGmailPlan.inboxCount === 1 ? "" : "es"}`
                  : ""}
              </p>
            ) : null}
            {showSkipExisting ? null : (
              <>
            <div className="space-y-2">
              <Label>Period</Label>
              <RadioGroup
                value={form.mode}
                onValueChange={(v: string) =>
                  patch("mode", v as "single" | "range")
                }
                className="grid grid-cols-1 gap-2 sm:grid-cols-2"
              >
                <label
                  className={cn(
                    "flex h-10 max-lg:h-11 cursor-pointer items-center gap-2.5 rounded-sm border border-border-strong px-3 text-sm text-foreground transition-[border-color,background-color,box-shadow] duration-240 ease-stripe hover:border-brand-200",
                    form.mode === "single" && "border-primary bg-accent shadow-[inset_0_0_0_1px_hsl(var(--primary))] dark:border-brand-300",
                  )}
                >
                  <RadioGroupItem value="single" />
                  Single month
                </label>
                <label
                  className={cn(
                    "flex h-10 max-lg:h-11 cursor-pointer items-center gap-2.5 rounded-sm border border-border-strong px-3 text-sm text-foreground transition-[border-color,background-color,box-shadow] duration-240 ease-stripe hover:border-brand-200",
                    form.mode === "range" && "border-primary bg-accent shadow-[inset_0_0_0_1px_hsl(var(--primary))] dark:border-brand-300",
                  )}
                >
                  <RadioGroupItem value="range" />
                  Date range
                </label>
              </RadioGroup>
            </div>

            {form.mode === "single" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <StatementMonthSelect
                  id="single-month"
                  value={form.fromMonth}
                  onChange={(m) => patch("fromMonth", m)}
                />
                <div className="space-y-1.5">
                  <Label htmlFor="single-year">Year</Label>
                  <Input
                    id="single-year"
                    type="number"
                    value={form.fromYear}
                    onChange={(e) => patch("fromYear", Number(e.target.value))}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <RadioGroup
                  value={form.rangeStyle}
                  onValueChange={(v: string) =>
                    patch("rangeStyle", v as "explicit" | "rolling")
                  }
                  className="space-y-2"
                >
                  <label className="flex cursor-pointer items-center gap-2 text-sm max-lg:min-h-11">
                    <RadioGroupItem value="explicit" />
                    From — to
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm max-lg:min-h-11">
                    <RadioGroupItem value="rolling" />
                    Last N months ending at
                  </label>
                </RadioGroup>

                {form.rangeStyle === "explicit" ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <StatementMonthSelect
                      id="range-from-month"
                      label="From month"
                      value={form.fromMonth}
                      onChange={(m) => patch("fromMonth", m)}
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="range-from-year">From year</Label>
                      <Input
                        id="range-from-year"
                        type="number"
                        value={form.fromYear}
                        onChange={(e) =>
                          patch("fromYear", Number(e.target.value))
                        }
                      />
                    </div>
                    <StatementMonthSelect
                      id="range-to-month"
                      label="To month"
                      value={form.toMonth}
                      onChange={(m) => patch("toMonth", m)}
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="range-to-year">To year</Label>
                      <Input
                        id="range-to-year"
                        type="number"
                        value={form.toYear}
                        onChange={(e) =>
                          patch("toYear", Number(e.target.value))
                        }
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="range-month-count">N Months</Label>
                      <Input
                        id="range-month-count"
                        type="number"
                        min={1}
                        max={60}
                        value={form.monthCount}
                        onChange={(e) =>
                          patch("monthCount", Number(e.target.value))
                        }
                      />
                    </div>
                    <StatementMonthSelect
                      id="range-end-month"
                      label="End month"
                      value={form.toMonth}
                      onChange={(m) => patch("toMonth", m)}
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="range-end-year">End year</Label>
                      <Input
                        id="range-end-year"
                        type="number"
                        value={form.toYear}
                        onChange={(e) =>
                          patch("toYear", Number(e.target.value))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
              </>
            )}

            {showSkipExisting ? (
              <div className="rounded-md border px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="skip-existing-soa"
                    className="flex items-center gap-2.5 text-sm text-foreground"
                  >
                    <SkipForward className="size-4 text-quiet" />
                    Skip cards with SOA
                  </label>
                  <Switch
                    id="skip-existing-soa"
                    checked={form.skipExistingCards}
                    onCheckedChange={(v) => patch("skipExistingCards", v)}
                  />
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <p className="text-eyebrow text-muted-foreground">After run</p>
              <div className="divide-y rounded-md border">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <MessageCircle className="size-4 text-quiet" />
                  Telegram
                </div>
                <Switch
                  aria-label="Telegram"
                  checked={form.notifyTelegram}
                  onCheckedChange={(v) => patch("notifyTelegram", v)}
                  disabled={!connected.has("telegram")}
                />
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <Slack className="size-4 text-quiet" />
                  Slack
                </div>
                <Switch
                  aria-label="Slack"
                  checked={form.notifySlack}
                  onCheckedChange={(v) => patch("notifySlack", v)}
                  disabled={!connected.has("slack")}
                />
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <Calendar className="size-4 text-quiet" />
                  <span className="flex items-center gap-1.5">
                    Google Calendar
                    <TooltipProvider delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            className="inline-flex items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground max-lg:min-h-11 max-lg:min-w-11"
                            aria-label="About Google Calendar"
                          >
                            <HelpCircle className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent
                          side="top"
                          className="max-w-xs text-xs leading-relaxed"
                        >
                          {GOOGLE_CALENDAR_HINT}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </span>
                </div>
                <Switch
                  aria-label="Google Calendar"
                  checked={form.createCalendar}
                  onCheckedChange={(v) => patch("createCalendar", v)}
                  disabled={
                    !connected.has("gmail") && !connected.has("google_calendar")
                  }
                />
              </div>
              </div>
            </div>
          </div>
        )}

        {!showProgress && (
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>Run</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
