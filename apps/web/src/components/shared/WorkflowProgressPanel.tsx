"use client";

import {
  CheckCircle2,
  Circle,
  FileText,
  Loader2,
  type LucideIcon,
  XCircle,
} from "lucide-react";

import { formatUserFacingErrorMessage } from "@/lib/errors/user-facing-message";
import { cn } from "@/lib/utils/cn";

export type WorkflowProgressStep = {
  id: string;
  label: string;
  status: "pending" | "active" | "done";
};

type WorkflowProgressPanelProps = {
  steps: WorkflowProgressStep[];
  activeStepIndex: number;
  progress: number;
  finished?: boolean;
  failed?: boolean;
  errorMessage?: string | null;
  detail?: string | null;
  icon?: LucideIcon;
  doneTitle?: string;
  failedTitle?: string;
  summaryLines?: string[];
  /** When set and total > 1, shows which item is currently processing within a batch. */
  itemProgress?: { index: number; total: number } | null;
  itemProgressNoun?: string;
  /** When false, a failed run keeps completed steps checked. */
  markFailedStep?: boolean;
};

function ProgressBar({ value, done }: { value: number; done: boolean }) {
  return (
    <div className="relative h-1 w-full overflow-hidden rounded-full bg-brand-50 dark:bg-navy-800">
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-stripe",
          done ? "bg-success" : "bg-gradient-to-r from-brand-500 via-primary to-magenta-350",
        )}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function WorkflowProgressPanel({
  steps,
  activeStepIndex,
  progress,
  finished = false,
  failed = false,
  errorMessage,
  detail = null,
  icon: Icon = FileText,
  doneTitle = "All done",
  failedTitle = "Run failed",
  summaryLines,
  itemProgress,
  itemProgressNoun = "Receipt",
  markFailedStep = true,
}: WorkflowProgressPanelProps) {
  const current = steps[activeStepIndex] ?? steps[0];
  const done = finished && !failed;
  const displayError = errorMessage
    ? formatUserFacingErrorMessage(errorMessage)
    : null;
  const showItemProgress =
    !done && !failed && itemProgress != null && itemProgress.total > 1;

  const title = done ? doneTitle : failed ? failedTitle : current?.label;

  return (
    <div
      className="min-w-0 space-y-5 overflow-hidden"
      aria-live="polite"
      aria-busy={!finished}
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <div
          className={cn(
            "relative flex size-10 shrink-0 items-center justify-center rounded-md [&_svg]:size-5",
            done && "bg-tone-success-bg text-tone-success-fg",
            failed && "bg-tone-danger-bg text-tone-danger-fg",
            !done && !failed && "bg-accent text-accent-foreground",
          )}
        >
          {!done && !failed && (
            <span
              className="absolute inset-0 animate-pulse-subtle rounded-md ring-1 ring-brand-200 dark:ring-brand-800"
              aria-hidden
            />
          )}
          {done ? <CheckCircle2 /> : failed ? <XCircle /> : <Icon />}
        </div>
        <div className="min-w-0 flex-1 space-y-1 pt-0.5">
          {showItemProgress ? (
            <p className="num text-xs text-muted-foreground">
              {itemProgressNoun} {itemProgress!.index} of {itemProgress!.total}
            </p>
          ) : null}
          <p className="truncate text-title text-foreground" title={title}>
            {title}
          </p>
          {failed && displayError ? (
            <p className="text-sm text-destructive">{displayError}</p>
          ) : !finished && detail ? (
            <p className="truncate text-sm text-muted-foreground" title={detail}>
              {detail}
            </p>
          ) : null}
        </div>
        <span className="num shrink-0 pt-0.5 text-sm text-muted-foreground">
          {progress}%
        </span>
      </div>

      <ProgressBar value={progress} done={done} />

      {(done || failed) && summaryLines?.length ? (
        <ul className="space-y-1 rounded-md border bg-muted px-4 py-3 text-sm text-soft">
          {summaryLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}

      <ol className="relative space-y-0">
        {steps.map((step, index) => {
          const isFailedStep =
            failed &&
            markFailedStep &&
            (step.status === "active" ||
              (!steps.some((s) => s.status === "active") &&
                index === activeStepIndex));
          const isComplete =
            !isFailedStep &&
            (done || step.status === "done" || index < activeStepIndex);
          const isCurrent = !finished && !failed && index === activeStepIndex;
          const isLast = index === steps.length - 1;

          return (
            <li
              key={step.id}
              className={cn(
                "relative flex min-w-0 items-start gap-3 pb-3 text-sm transition-colors duration-300",
                isLast && "pb-0",
                isComplete && "text-soft",
                isCurrent && "font-medium text-foreground",
                isFailedStep && "font-medium text-destructive",
                !isComplete && !isCurrent && !isFailedStep && "text-quiet",
              )}
            >
              {!isLast && (
                <span
                  className={cn(
                    "absolute left-[7px] top-5 h-[calc(100%-1.25rem)] w-px",
                    isComplete ? "bg-success/40" : isFailedStep ? "bg-destructive/40" : "bg-border",
                  )}
                  aria-hidden
                />
              )}
              <span className="relative mt-0.5 flex size-4 shrink-0 items-center justify-center">
                {isFailedStep ? (
                  <XCircle className="size-4 text-destructive" aria-hidden />
                ) : isComplete ? (
                  <CheckCircle2 className="size-4 text-success" aria-hidden />
                ) : isCurrent ? (
                  <Loader2
                    className="size-4 animate-spin text-primary dark:text-accent-foreground"
                    aria-hidden
                  />
                ) : (
                  <Circle className="size-3.5 text-border-strong" aria-hidden />
                )}
              </span>
              <span className="min-w-0 truncate">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
