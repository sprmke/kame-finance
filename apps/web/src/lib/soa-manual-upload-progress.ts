/** Shared manual SOA upload progress model (client + server). */

export type SoaManualUploadStepId =
  | "upload"
  | "read"
  | "identify"
  | "analyze"
  | "save"
  | "dues";

export type SoaManualUploadStepStatus = "pending" | "active" | "done";

export type SoaManualUploadStepSnapshot = {
  id: SoaManualUploadStepId;
  label: string;
  status: SoaManualUploadStepStatus;
};

export type SoaManualUploadProgressStatus = "running" | "completed" | "failed";

export type SoaManualUploadItemProgress = {
  index: number;
  total: number;
};

export type SoaManualUploadProgressSnapshot = {
  processId: string;
  status: SoaManualUploadProgressStatus;
  progress: number;
  steps: SoaManualUploadStepSnapshot[];
  detail: string | null;
  error: string | null;
  item: SoaManualUploadItemProgress;
};

export type SoaManualUploadPrepProgress = {
  total: number;
  uploaded: number;
};

export function buildSoaManualUploadStepPlan(): SoaManualUploadStepSnapshot[] {
  return [
    { id: "upload", label: "Uploading statement", status: "pending" },
    { id: "read", label: "Reading statement", status: "pending" },
    { id: "identify", label: "Identifying card", status: "pending" },
    { id: "analyze", label: "Analyzing statement", status: "pending" },
    { id: "save", label: "Saving statement", status: "pending" },
    { id: "dues", label: "Updating due dates", status: "pending" },
  ];
}

export function buildManualUploadPrepSteps(
  progress: SoaManualUploadPrepProgress,
): SoaManualUploadStepSnapshot[] {
  const steps = buildSoaManualUploadStepPlan();
  const uploadedAll = progress.total > 0 && progress.uploaded >= progress.total;
  return steps.map((step, index) => {
    if (index === 0) {
      return {
        ...step,
        label:
          progress.total > 1
            ? `Uploading ${progress.total} statements`
            : "Uploading statement",
        status: uploadedAll ? "done" : "active",
      };
    }
    return step;
  });
}

export function manualUploadPrepDetail(
  progress: SoaManualUploadPrepProgress,
): string | null {
  if (progress.total > 1) {
    return `${progress.uploaded} of ${progress.total} uploaded`;
  }
  return null;
}

export function computeManualUploadPrepProgressPercent(
  progress: SoaManualUploadPrepProgress,
): number {
  const ratio =
    progress.total > 0 ? progress.uploaded / progress.total : 0;
  return Math.round(6 + ratio * 14);
}

export const SOA_MANUAL_UPLOAD_STEP_WEIGHTS: Record<
  SoaManualUploadStepId,
  number
> = {
  upload: 10,
  read: 24,
  identify: 16,
  analyze: 26,
  save: 14,
  dues: 10,
};

export function activeManualUploadStepIndexFromSteps(
  steps: SoaManualUploadStepSnapshot[],
  status: SoaManualUploadProgressStatus,
): number {
  if (status === "completed") {
    return Math.max(0, steps.length - 1);
  }
  const active = steps.findIndex((s) => s.status === "active");
  if (active >= 0) return active;
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i]?.status === "done") {
      return Math.min(i + 1, steps.length - 1);
    }
  }
  return 0;
}

export function computeSoaManualUploadProgressPercent(
  steps: SoaManualUploadStepSnapshot[],
): number {
  let doneWeight = 0;
  let totalWeight = 0;

  for (const step of steps) {
    const weight = SOA_MANUAL_UPLOAD_STEP_WEIGHTS[step.id];
    totalWeight += weight;
    if (step.status === "done") {
      doneWeight += weight;
    } else if (step.status === "active") {
      doneWeight += weight * 0.2;
    }
  }

  if (totalWeight <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((doneWeight / totalWeight) * 100)));
}

export function mapServerProgressToUploadPhase(serverPercent: number): number {
  const floor = computeManualUploadPrepProgressPercent({
    total: 1,
    uploaded: 1,
  });
  const headroom = 100 - floor;
  return floor + Math.round((serverPercent * headroom) / 100);
}
