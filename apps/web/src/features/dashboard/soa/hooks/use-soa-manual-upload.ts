"use client";

import { useRef, useState } from "react";

import { api } from "@/lib/api/client";
import { formatUserFacingErrorMessage } from "@/lib/errors/user-facing-message";
import { MANUAL_SOA_MAX_BYTES } from "@/lib/files/sniff-upload";
import type { SoaManualUploadPrepProgress } from "@/lib/soa-manual-upload-progress";

import type { SoaManualUploadSettled } from "./use-soa-manual-upload-progress";

export type ManualSoaConfirmPending = {
  fileName: string;
  reason: "out_of_range" | "unknown_month";
  detected: { month: number; year: number } | null;
  periodMonths: { month: number; year: number }[];
  periodLabel: string;
  preview: {
    issuerId: string;
    bankLabel: string;
    cardLast4: string;
    statementDate: string;
    dueDate: string;
    minimumDue: string;
    totalDue: string;
    transactionCount: number;
    month: number | null;
    year: number | null;
    usedAi: boolean;
  };
  storagePath: string;
  mimeType?: string;
};

type ConfirmDecision =
  | { action: "skip" }
  | { action: "force"; month: number; year: number }
  | { action: "outOfRange" };

type SavedPreview = ManualSoaConfirmPending["preview"] & {
  status: "saved" | "updated";
  cardCreated: boolean;
};

function clientFileError(file: File): string | null {
  if (file.size <= 0) return "This file is empty.";
  if (file.size > MANUAL_SOA_MAX_BYTES) return "File too large (max 15MB)";
  return null;
}

function previewSummaryLine(preview: SavedPreview): string {
  const card = preview.cardLast4
    ? `${preview.bankLabel} ···· ${preview.cardLast4}`
    : preview.bankLabel;
  const amount = preview.totalDue && preview.totalDue !== "—"
    ? ` · ${preview.totalDue}`
    : "";
  const verb = preview.status === "updated" ? "updated" : "saved";
  const created = preview.cardCreated ? " · card added" : "";
  return `${card}${amount} ${verb}${created}`;
}

export function useSoaManualUpload(periodId: string, onSaved: () => void) {
  const fileRef = useRef<HTMLInputElement>(null);
  const processUpload = api.soa.processManualUpload.useMutation();
  const failProgress = api.soa.failManualUploadProgress.useMutation();
  const [isPending, setIsPending] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [prepProgress, setPrepProgress] =
    useState<SoaManualUploadPrepProgress | null>(null);
  const [processId, setProcessId] = useState<string | null>(null);
  const [settled, setSettled] = useState<SoaManualUploadSettled>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [summaryLines, setSummaryLines] = useState<string[]>([]);
  const [itemTotal, setItemTotal] = useState(1);
  const [confirmPending, setConfirmPending] =
    useState<ManualSoaConfirmPending | null>(null);
  const confirmResolver = useRef<((decision: ConfirmDecision) => void) | null>(
    null,
  );
  const savedDuringRun = useRef(false);

  function triggerFilePicker() {
    const input = fileRef.current;
    if (!input || input.disabled) return;
    const withPicker = input as HTMLInputElement & {
      showPicker?: () => void;
    };
    try {
      if (typeof withPicker.showPicker === "function") {
        withPicker.showPicker();
        return;
      }
    } catch {
      // Fall through to click() when showPicker is blocked.
    }
    input.click();
  }

  function resolveConfirm(decision: ConfirmDecision) {
    confirmResolver.current?.(decision);
    confirmResolver.current = null;
    setConfirmPending(null);
  }

  function waitForConfirm(
    pending: ManualSoaConfirmPending,
  ): Promise<ConfirmDecision> {
    setConfirmPending(pending);
    return new Promise((resolve) => {
      confirmResolver.current = resolve;
    });
  }

  function resetProgress() {
    setProgressOpen(false);
    setPrepProgress(null);
    setProcessId(null);
    setSettled(null);
    setErrorMessage(null);
    setSummaryLines([]);
    setItemTotal(1);
    setIsPending(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function processItem(
    storagePath: string,
    originalFileName: string,
    mimeType: string | undefined,
    itemIndex: number,
    total: number,
    extra?: {
      forceMonth?: number;
      forceYear?: number;
      allowOutOfRange?: boolean;
      processId?: string;
    },
  ) {
    const nextProcessId = extra?.processId ?? crypto.randomUUID();
    setPrepProgress(null);
    setProcessId(nextProcessId);
    const result = await processUpload.mutateAsync({
      periodId,
      storagePath,
      originalFileName,
      mimeType,
      processId: nextProcessId,
      itemIndex,
      itemTotal: total,
      forceMonth: extra?.forceMonth,
      forceYear: extra?.forceYear,
      allowOutOfRange: extra?.allowOutOfRange,
    });
    return { result, processId: nextProcessId };
  }

  async function uploadFiles(files: File[]) {
    if (!files.length || isPending) return;
    const total = files.length;
    setIsPending(true);
    setProgressOpen(true);
    setSettled(null);
    setErrorMessage(null);
    setSummaryLines([]);
    setProcessId(null);
    setItemTotal(total);
    setPrepProgress({ total, uploaded: 0 });
    savedDuringRun.current = false;

    let saved = 0;
    let updated = 0;
    let skipped = 0;
    const failures: string[] = [];
    const lines: string[] = [];
    const uploaded: {
      fileName: string;
      storagePath: string;
      originalFileName: string;
      mimeType?: string;
    }[] = [];
    let lastProcessId: string | null = null;

    try {
      for (const [index, file] of files.entries()) {
        const localError = clientFileError(file);
        if (localError) {
          failures.push(`${file.name}: ${localError}`);
          continue;
        }

        setPrepProgress({ total, uploaded: index });
        const form = new FormData();
        form.set("file", file);
        let body: {
          storagePath?: string;
          originalFileName?: string;
          mimeType?: string;
          error?: string;
        };
        try {
          const res = await fetch("/api/soa/manual-upload", {
            method: "POST",
            body: form,
          });
          body = (await res.json().catch(() => ({}))) as typeof body;
          if (!res.ok || !body.storagePath) {
            failures.push(
              `${file.name}: ${formatUserFacingErrorMessage(body.error ?? "Upload failed")}`,
            );
            continue;
          }
        } catch {
          failures.push(`${file.name}: Upload failed`);
          continue;
        }

        uploaded.push({
          fileName: file.name,
          storagePath: body.storagePath,
          originalFileName: body.originalFileName ?? file.name,
          mimeType: body.mimeType ?? file.type,
        });
        setPrepProgress({ total, uploaded: uploaded.length });
      }

      if (uploaded.length === 0) {
        setSettled("error");
        setErrorMessage(failures.join(" ") || "Upload failed");
        return;
      }

      setPrepProgress(null);
      setItemTotal(uploaded.length);

      for (const [index, item] of uploaded.entries()) {
        const itemIndex = index + 1;
        let processed: Awaited<ReturnType<typeof processItem>>;
        try {
          processed = await processItem(
            item.storagePath,
            item.originalFileName,
            item.mimeType,
            itemIndex,
            uploaded.length,
          );
          lastProcessId = processed.processId;
        } catch (error) {
          failures.push(
            `${item.fileName}: ${formatUserFacingErrorMessage(
              error instanceof Error
                ? error.message
                : "Could not analyze this statement.",
            )}`,
          );
          continue;
        }
        let result = processed.result;

        if (result.status === "needs_confirmation") {
          const decision = await waitForConfirm({
            fileName: result.fileName,
            reason: result.reason,
            detected: result.detected,
            periodMonths: result.periodMonths,
            periodLabel: result.periodLabel,
            preview: result.preview,
            storagePath: item.storagePath,
            mimeType: item.mimeType,
          });
          if (decision.action === "skip") {
            skipped += 1;
            continue;
          }
          try {
            processed = await processItem(
              item.storagePath,
              item.originalFileName,
              item.mimeType,
              itemIndex,
              uploaded.length,
              {
                processId: processed.processId,
                ...(decision.action === "force"
                  ? { forceMonth: decision.month, forceYear: decision.year }
                  : { allowOutOfRange: true }),
              },
            );
            lastProcessId = processed.processId;
            result = processed.result;
          } catch (error) {
            failures.push(
              `${item.fileName}: ${formatUserFacingErrorMessage(
                error instanceof Error
                  ? error.message
                  : "Could not analyze this statement.",
              )}`,
            );
            continue;
          }
        }

        if (result.status === "error") {
          failures.push(
            `${item.fileName}: ${formatUserFacingErrorMessage(result.message)}`,
          );
          continue;
        }
        if (result.status === "needs_confirmation") {
          failures.push(
            `${item.fileName}: Statement month still does not match this period.`,
          );
          continue;
        }

        if (result.status === "updated") updated += 1;
        else saved += 1;
        savedDuringRun.current = true;
        lines.push(
          previewSummaryLine({
            ...result.preview,
            status: result.status,
            cardCreated: result.cardCreated,
          }),
        );
        setSummaryLines([...lines]);
      }

      if (skipped > 0 && saved + updated > 0) {
        lines.push(
          skipped === 1 ? "1 statement skipped" : `${skipped} statements skipped`,
        );
        setSummaryLines([...lines]);
      }

      if (savedDuringRun.current) onSaved();

      if (saved + updated === 0) {
        const message =
          failures.join(" ") ||
          (skipped > 0
            ? "No statements were imported."
            : "Upload failed");
        if (skipped > 0 && lastProcessId) {
          await failProgress
            .mutateAsync({ processId: lastProcessId, message })
            .catch(() => undefined);
        }
        setSettled("error");
        setErrorMessage(message);
        setPrepProgress(null);
        return;
      }

      if (failures.length > 0) {
        setSettled("error");
        setErrorMessage(failures.join(" "));
        setPrepProgress(null);
        return;
      }

      setSettled("success");
      setErrorMessage(null);
      setPrepProgress(null);
    } catch (error) {
      setSettled("error");
      setErrorMessage(
        formatUserFacingErrorMessage(
          error instanceof Error ? error.message : "Upload failed",
        ),
      );
      setPrepProgress(null);
    } finally {
      setIsPending(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const list = event.target.files;
    if (!list?.length) return;
    void uploadFiles([...list]);
  }

  function handleProgressComplete() {
    resetProgress();
  }

  function handleProgressOpenChange(open: boolean) {
    if (!open && isPending) return;
    if (!open && settled === "success" && progressOpen) return;
    if (!open) {
      resetProgress();
    } else {
      setProgressOpen(true);
    }
  }

  function handleRetry() {
    resetProgress();
    triggerFilePicker();
  }

  return {
    fileRef,
    isPending,
    progressOpen: progressOpen && confirmPending === null,
    prepProgress,
    processId,
    settled,
    errorMessage,
    summaryLines,
    itemTotal,
    confirmPending,
    triggerFilePicker,
    handleFileInputChange,
    resolveConfirm,
    handleProgressComplete,
    handleProgressOpenChange,
    handleRetry,
  };
}
