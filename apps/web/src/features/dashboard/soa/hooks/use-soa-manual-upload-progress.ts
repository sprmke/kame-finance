"use client";

import { useEffect, useMemo } from "react";

import {
  activeManualUploadStepIndexFromSteps,
  buildSoaManualUploadStepPlan,
  mapServerProgressToUploadPhase,
  type SoaManualUploadStepSnapshot,
} from "@/lib/soa-manual-upload-progress";
import { api } from "@/lib/api/client";

export type SoaManualUploadSettled = "success" | "error" | null;

export function useSoaManualUploadProgress(
  processId: string | null,
  isPending: boolean,
  settled: SoaManualUploadSettled,
) {
  const fallbackSteps = useMemo(() => buildSoaManualUploadStepPlan(), []);
  const utils = api.useUtils();
  const { data: serverProgress, refetch } =
    api.soa.getManualUploadProgress.useQuery(
      { processId: processId! },
      {
        enabled: Boolean(processId),
        refetchInterval: (query) => {
          if (!processId) return false;
          if (isPending && settled === null) return 400;
          const status = query.state.data?.status;
          if (
            settled !== null &&
            status !== "completed" &&
            status !== "failed"
          ) {
            return 400;
          }
          return false;
        },
      },
    );

  useEffect(() => {
    if (!processId || settled === null) return;
    void refetch();
    void utils.soa.getManualUploadProgress.invalidate({ processId });
  }, [processId, settled, refetch, utils]);

  const succeeded = settled === "success";
  const failed = settled === "error";

  return useMemo(() => {
    const steps = serverProgress?.steps ?? fallbackSteps;
    const status = succeeded
      ? "completed"
      : failed
        ? "failed"
        : (serverProgress?.status ?? "running");
    const awaitingSnapshot = isPending && settled === null && !serverProgress;
    const progress = succeeded
      ? 100
      : awaitingSnapshot
        ? mapServerProgressToUploadPhase(0)
        : mapServerProgressToUploadPhase(serverProgress?.progress ?? 0);
    const activeStepIndex = activeManualUploadStepIndexFromSteps(steps, status);
    const detail = serverProgress?.detail ?? null;
    const item = serverProgress?.item ?? null;
    const error = serverProgress?.error ?? null;

    return {
      steps: steps as SoaManualUploadStepSnapshot[],
      activeStepIndex,
      progress,
      detail,
      finished: succeeded,
      failed,
      item,
      error,
    };
  }, [
    serverProgress,
    fallbackSteps,
    succeeded,
    failed,
    isPending,
    settled,
  ]);
}
