"use client";

import { useEffect, useMemo } from "react";
import { FileText } from "lucide-react";

import { WorkflowProgressPanel } from "@/components/shared/WorkflowProgressPanel";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WORKFLOW_DONE_DISMISS_MS } from "@/lib/constants/workflow-ui";
import {
  buildManualUploadPrepSteps,
  computeManualUploadPrepProgressPercent,
  manualUploadPrepDetail,
  type SoaManualUploadPrepProgress,
} from "@/lib/soa-manual-upload-progress";

import { useSoaManualUploadProgress } from "../hooks/use-soa-manual-upload-progress";
import type { SoaManualUploadSettled } from "../hooks/use-soa-manual-upload-progress";

type ManualSoaUploadProgressDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  processId: string | null;
  prepProgress: SoaManualUploadPrepProgress | null;
  isPending: boolean;
  settled: SoaManualUploadSettled;
  errorMessage: string | null;
  summaryLines: string[];
  itemTotal: number;
  onComplete?: () => void;
  onRetry?: () => void;
};

function dialogTitle(options: {
  prepProgress: SoaManualUploadPrepProgress | null;
  itemTotal: number;
  settled: SoaManualUploadSettled;
  mixed: boolean;
}): string {
  if (options.mixed) return "Some statements failed";
  if (options.settled === "error") return "Upload failed";
  if (options.settled === "success") {
    return options.itemTotal > 1 ? "Statements saved" : "Statement saved";
  }
  if (options.prepProgress) {
    return options.prepProgress.total > 1
      ? "Uploading statements"
      : "Uploading statement";
  }
  return options.itemTotal > 1 ? "Analyzing statements" : "Analyzing statement";
}

function PrepPanel({
  progress,
  failed = false,
  errorMessage,
}: {
  progress: SoaManualUploadPrepProgress;
  failed?: boolean;
  errorMessage?: string | null;
}) {
  const steps = useMemo(() => buildManualUploadPrepSteps(progress), [progress]);
  return (
    <WorkflowProgressPanel
      steps={steps}
      activeStepIndex={0}
      progress={computeManualUploadPrepProgressPercent(progress)}
      finished={failed}
      failed={failed}
      errorMessage={errorMessage}
      detail={manualUploadPrepDetail(progress)}
      icon={FileText}
      doneTitle="Statement saved"
      failedTitle="Upload failed"
      itemProgress={
        progress.total > 1
          ? { index: Math.max(1, progress.uploaded), total: progress.total }
          : null
      }
      itemProgressNoun="Statement"
    />
  );
}

export function ManualSoaUploadProgressDialog({
  open,
  onOpenChange,
  processId,
  prepProgress,
  isPending,
  settled,
  errorMessage,
  summaryLines,
  itemTotal,
  onComplete,
  onRetry,
}: ManualSoaUploadProgressDialogProps) {
  const live = useSoaManualUploadProgress(
    processId,
    isPending && settled === null && !prepProgress,
    settled,
  );
  const mixed = !isPending && settled === "error" && summaryLines.length > 0;
  const failed = !isPending && settled === "error";
  const finished = !isPending && settled === "success";
  const anyRunning = isPending && settled === null;
  const showPrep =
    prepProgress != null &&
    (settled === null || (failed && !processId && !mixed));

  useEffect(() => {
    if (!finished || !open) return;
    const timer = window.setTimeout(() => {
      onComplete?.();
    }, Math.max(WORKFLOW_DONE_DISMISS_MS, 1600));
    return () => window.clearTimeout(timer);
  }, [finished, open, onComplete]);

  function handleOpenChange(next: boolean) {
    if (!next && anyRunning) return;
    if (!next && settled === "success" && open) return;
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-h-[90vh] max-w-lg overflow-x-hidden overflow-y-auto"
        showCloseButton={!anyRunning && settled !== "success"}
        onPointerDownOutside={(e) => {
          if (anyRunning || (settled === "success" && open)) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (anyRunning || (settled === "success" && open)) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {dialogTitle({ prepProgress, itemTotal, settled, mixed })}
          </DialogTitle>
        </DialogHeader>

        {showPrep && prepProgress ? (
          <PrepPanel
            progress={prepProgress}
            failed={failed}
            errorMessage={errorMessage}
          />
        ) : (
          <WorkflowProgressPanel
            steps={live.steps}
            activeStepIndex={live.activeStepIndex}
            progress={finished ? 100 : live.progress}
            finished={finished || live.finished}
            failed={failed || live.failed}
            errorMessage={failed ? errorMessage ?? live.error : live.error}
            detail={live.detail}
            icon={FileText}
            doneTitle={itemTotal > 1 ? "Statements saved" : "Statement saved"}
            failedTitle={mixed ? "Some statements failed" : "Upload failed"}
            summaryLines={finished || mixed ? summaryLines : undefined}
            markFailedStep={
              !mixed || live.steps.some((step) => step.status === "active")
            }
            itemProgress={
              live.item ??
              (itemTotal > 1 ? { index: 1, total: itemTotal } : null)
            }
            itemProgressNoun="Statement"
          />
        )}

        {failed || mixed ? (
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            {onRetry ? (
              <Button variant="outline" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
