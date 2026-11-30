"use client";

import { formatDistanceToNow } from "date-fns";
import {
  Bell,
  FileText,
  Pencil,
  Play,
  Trash2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import type { inferRouterOutputs } from "@trpc/server";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  getAutomationRunResultPresentation,
  parseAutomationRunResult,
} from "@/lib/automation-run-summary";
import {
  automationJobTypeLabel,
  isManagedAutomationJobType,
} from "@/lib/automations/job-types";
import {
  formatScheduleLabel,
  readScheduleConfigFromJob,
} from "@/lib/automations/schedule";
import { api } from "@/lib/api/client";
import { formatUserFacingErrorMessage } from "@/lib/errors/user-facing-message";
import type { AppRouter } from "@/server/routers/_app";

import { AutomationRunResultPanel } from "./AutomationRunResultPanel";

type AutomationJob =
  inferRouterOutputs<AppRouter>["automations"]["list"][number];

const JOB_ICONS: Record<string, LucideIcon> = {
  send_due_reminders: Bell,
  run_soa_pipeline: FileText,
};

type AutomationJobCardProps = {
  job: AutomationJob;
  onEdit: (job: AutomationJob) => void;
  onRunNow: (job: AutomationJob) => void;
  isRunPending?: boolean;
};

export function AutomationJobCard({
  job,
  onEdit,
  onRunNow,
  isRunPending = false,
}: AutomationJobCardProps) {
  const utils = api.useUtils();
  const scheduleConfig = readScheduleConfigFromJob(job);

  const setActive = api.automations.setActive.useMutation({
    onSuccess: () => {
      void utils.automations.list.invalidate();
      void utils.overview.stats.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = api.automations.delete.useMutation({
    onSuccess: () => {
      toast.success("Automation deleted");
      void utils.automations.list.invalidate();
      void utils.overview.stats.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const isManagedJob = isManagedAutomationJobType(job.jobType);

  const lastRunResult = parseAutomationRunResult(
    job.jobType,
    job.lastRun?.resultSummary,
  );
  const lastRunFailed = job.lastRun?.status === "failed";
  const lastRunError = job.lastRun?.errorMessage;
  const lastRunPresentation = lastRunFailed
    ? {
        tone: "error" as const,
        lines: [formatUserFacingErrorMessage(lastRunError ?? "Run failed")],
      }
    : getAutomationRunResultPresentation(job.jobType, lastRunResult);

  const JobIcon = JOB_ICONS[job.jobType] ?? Zap;
  const nextRunLabel =
    job.nextRunAt && job.isActive
      ? new Date(job.nextRunAt) <= new Date()
        ? "now"
        : formatDistanceToNow(new Date(job.nextRunAt), { addSuffix: true })
      : null;

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-4 p-5 pb-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-accent text-accent-foreground">
            <JobIcon className="size-4" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-title text-foreground">{job.name}</h3>
              <StatusBadge
                label={job.isActive ? "Active" : "Paused"}
                variant={job.isActive ? "success" : "muted"}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {automationJobTypeLabel(job.jobType)}
            </p>
          </div>
        </div>
        <Switch
          checked={job.isActive}
          disabled={setActive.isPending}
          aria-label={job.isActive ? "Pause automation" : "Enable automation"}
          onCheckedChange={(checked) =>
            setActive.mutate({ jobId: job.id, isActive: checked })
          }
          className="mt-1.5"
        />
      </div>

      <div className="flex-1 space-y-3 px-5 pb-5">
        <dl className="divide-y rounded-sm border text-sm">
          <div className="flex items-baseline justify-between gap-4 px-3 py-2">
            <dt className="text-muted-foreground">Schedule</dt>
            <dd className="text-right text-foreground">
              {formatScheduleLabel(scheduleConfig)}
            </dd>
          </div>
          {nextRunLabel ? (
            <div className="flex items-baseline justify-between gap-4 px-3 py-2">
              <dt className="text-muted-foreground">Next run</dt>
              <dd className="text-right text-foreground">{nextRunLabel}</dd>
            </div>
          ) : null}
          {job.lastRunAt ? (
            <div className="flex items-baseline justify-between gap-4 px-3 py-2">
              <dt className="text-muted-foreground">Last run</dt>
              <dd className="text-right text-foreground">
                {formatDistanceToNow(new Date(job.lastRunAt), {
                  addSuffix: true,
                })}
              </dd>
            </div>
          ) : null}
        </dl>
        {job.lastRunAt && lastRunPresentation ? (
          <AutomationRunResultPanel
            tone={lastRunPresentation.tone}
            lines={lastRunPresentation.lines}
          />
        ) : null}
      </div>

      <div className="flex items-center gap-1 border-t bg-muted/50 px-3 py-2.5">
        <Button
          variant="ghost"
          size="sm"
          className="h-11 sm:h-8"
          aria-label="Edit automation"
          onClick={() => onEdit(job)}
        >
          <Pencil />
          Edit
        </Button>
        {!isManagedJob && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-11 text-destructive hover:text-destructive sm:h-8"
                aria-label="Delete automation"
              >
                <Trash2 />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete automation?</AlertDialogTitle>
                <AlertDialogDescription>
                  {job.name} will stop running on its schedule.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => remove.mutate({ jobId: job.id })}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <Button
          size="sm"
          className="ml-auto h-11 sm:h-8"
          onClick={() => onRunNow(job)}
          disabled={isRunPending}
        >
          <Play />
          Run now
        </Button>
      </div>
    </Card>
  );
}
