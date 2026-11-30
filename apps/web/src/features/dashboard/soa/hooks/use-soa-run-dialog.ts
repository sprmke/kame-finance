"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api/client";
import {
  toastErrorUnlessGoogleReconnect,
  toastOrOpenGoogleReconnect,
} from "@/lib/auth/toast-unless-google-reconnect";

import type { RunSoaSettled } from "../components/RunSoaDialog";
import {
  toRunSoaPipelineInput,
  type RunSoaFormValues,
} from "../lib/run-soa-progress";

interface SoaRunPipelineResult {
  ok: boolean;
  periodId?: string | null;
  message?: string;
  warning?: string;
  parsedCount?: number;
  skippedCardCount?: number;
}

export interface UseSoaRunDialogOptions {
  initial?: Partial<RunSoaFormValues>;
  onRunSuccess?: (result: SoaRunPipelineResult) => void | Promise<void>;
  onAfterRunComplete?: (periodId: string | null) => void;
}

export function useSoaRunDialog(options: UseSoaRunDialogOptions = {}) {
  const [runOpen, setRunOpen] = useState(false);
  const [runInitial, setRunInitial] = useState<
    Partial<RunSoaFormValues> | undefined
  >();
  const [runSettled, setRunSettled] = useState<RunSoaSettled>(null);
  const [runErrorMessage, setRunErrorMessage] = useState<string | null>(null);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const lastPeriodIdRef = useRef<string | null>(null);
  const [showSkipExisting, setShowSkipExisting] = useState(false);

  const runPipeline = api.soa.runPipeline.useMutation({
    onSuccess: async (result) => {
      if (!result.ok) {
        setRunErrorMessage(result.message ?? "SOA run failed");
        setRunSettled("error");
        toastOrOpenGoogleReconnect(result.message, {
          duration: 15000,
          fallback: "SOA run failed",
        });
        return;
      }

      lastPeriodIdRef.current = result.periodId ?? null;
      setRunSettled("success");
      if (result.warning) {
        toast.warning(result.warning, { duration: 8000 });
      } else if (
        (result.parsedCount ?? 1) === 0 &&
        (result.skippedCardCount ?? 0) > 0
      ) {
        toast.success("Cards with SOA were skipped");
      } else if ((result.parsedCount ?? 1) === 0) {
        toast.warning("No statements found for this period.", {
          duration: 8000,
        });
      } else {
        toast.success("SOA run complete");
      }
      await options.onRunSuccess?.(result);
    },
    onError: (error) => {
      setRunErrorMessage(error.message);
      setRunSettled("error");
      toastErrorUnlessGoogleReconnect(error);
    },
  });

  function handleRunDialogOpenChange(open: boolean) {
    setRunOpen(open);
    if (!open) {
      setRunSettled(null);
      setRunErrorMessage(null);
      setActiveRunId(null);
      lastPeriodIdRef.current = null;
      setShowSkipExisting(false);
    }
  }

  function handleRunComplete() {
    const periodId = lastPeriodIdRef.current;
    setRunOpen(false);
    setRunSettled(null);
    setRunErrorMessage(null);
    setActiveRunId(null);
    lastPeriodIdRef.current = null;
    setShowSkipExisting(false);
    options.onAfterRunComplete?.(periodId);
  }

  function openRun(
    initial?: Partial<RunSoaFormValues>,
    openOptions?: { rerun?: boolean },
  ) {
    setRunInitial(initial);
    setShowSkipExisting(openOptions?.rerun ?? false);
    setRunOpen(true);
  }

  return {
    runOpen,
    setRunOpen,
    openRun,
    runPipeline,
    runDialogProps: {
      open: runOpen,
      onOpenChange: handleRunDialogOpenChange,
      initial: runInitial ?? options.initial,
      runId: activeRunId,
      isPending: runPipeline.isPending,
      settled: runSettled,
      errorMessage: runErrorMessage,
      onRunComplete: handleRunComplete,
      showSkipExisting,
      onSubmit: (values: RunSoaFormValues) => {
        const runId = crypto.randomUUID();
        setActiveRunId(runId);
        setRunSettled(null);
        setRunErrorMessage(null);
        runPipeline.mutate(toRunSoaPipelineInput(values, runId));
      },
    },
  };
}
