"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import type {
  CardUploadJob,
  ReceiptUploadOptions,
} from "@/components/shared/ReceiptBatchUploadProgressDialog";
import type { ReceiptBatchPrepProgress } from "@/lib/receipt-upload-progress";
import type { ReceiptBatchTransactionMode } from "@/lib/receipts/batch-transaction-mode";
import { api } from "@/lib/api/client";
import { AI_SKIP_NO_KEYS_MESSAGE } from "@/lib/receipts/ai-skip";
import { isCleanSuccess, uncheckedWarning } from "@/lib/receipts/unchecked";

function isSoftPaymentCode(code: string | undefined): boolean {
  return (
    code === "ai_skipped_no_keys" ||
    code === "validate_only" ||
    code === "attach_only"
  );
}

function summarizeGroupResults(
  receipts: Array<{
    payment:
      | { ok: true; thresholdMet?: boolean; paymentSequenceLabel?: string }
      | { ok: false; code?: string; reason?: string };
    receipt: { parsedCardLast4?: string | null };
  }>,
): { settled: "success" | "error"; errorMessage: string | null } {
  const hardFailure = receipts.find(
    (row) => !row.payment.ok && !isSoftPaymentCode(row.payment.code),
  );

  if (hardFailure && !hardFailure.payment.ok) {
    return {
      settled: "error",
      errorMessage: hardFailure.payment.reason ?? "Upload failed",
    };
  }

  return { settled: "success", errorMessage: null };
}

export function useReceiptUploadFlow(
  connected: Set<string>,
  options?: { onBatchSuccess?: () => void },
) {
  const utils = api.useUtils();
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingDueEntryIdRef = useRef<string | null>(null);

  const [progressOpen, setProgressOpen] = useState(false);
  const [cardJobs, setCardJobs] = useState<CardUploadJob[]>([]);
  const [batchProgress, setBatchProgress] =
    useState<ReceiptBatchPrepProgress | null>(null);
  const [pendingBatch, setPendingBatch] = useState<{
    files: File[];
    dueEntryId?: string;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const uploadOptions = useMemo(
    (): ReceiptUploadOptions => ({
      markPaid: true,
      updateCalendar:
        connected.has("gmail") || connected.has("google_calendar"),
    }),
    [connected],
  );

  const analyzeUploadBatch = api.receipts.analyzeUploadBatch.useMutation();
  const processUploadBatch = api.receipts.processUploadBatch.useMutation();

  async function uploadRawFile(file: File) {
    const form = new FormData();
    form.append("file", file);
    form.append("markPaid", "true");
    form.append(
      "updateCalendar",
      uploadOptions.updateCalendar ? "true" : "false",
    );

    const res = await fetch("/api/receipts/upload", {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(body?.error ?? "Upload failed");
    }

    const { storagePath } = (await res.json()) as { storagePath: string };
    return {
      storagePath,
      originalFileName: file.name,
    };
  }

  async function uploadFiles(
    files: File[],
    dueEntryId?: string,
    transactionMode: ReceiptBatchTransactionMode = "separate",
  ) {
    if (files.length === 0) return;

    const total = files.length;

    setProgressOpen(true);
    setCardJobs([]);
    setBatchProgress({ total, uploaded: 0, phase: "uploading" });
    setIsUploading(true);

    try {
      const uploadedItems = [];
      for (let index = 0; index < files.length; index++) {
        uploadedItems.push(await uploadRawFile(files[index]!));
        setBatchProgress({
          total,
          uploaded: index + 1,
          phase: "uploading",
        });
      }

      setBatchProgress({ total, uploaded: total, phase: "analyzing" });

      const analysis = await analyzeUploadBatch.mutateAsync({
        items: uploadedItems,
        dueEntryId,
        transactionMode,
      });

      const jobs: CardUploadJob[] = analysis.groups.map((group) => ({
        processId: crypto.randomUUID(),
        cardLabel: group.label,
        receiptCount: group.items.length,
        settled: null,
        errorMessage: null,
      }));

      setBatchProgress({ total, uploaded: total, phase: "processing" });
      setCardJobs(jobs);

      const result = await processUploadBatch.mutateAsync({
        groups: analysis.groups.map((group, index) => ({
          processId: jobs[index]!.processId,
          cardLabel: group.label,
          items: group.items,
        })),
        dueEntryId,
        markPaid: true,
        updateCalendar: uploadOptions.updateCalendar,
      });

      setCardJobs(
        jobs.map((job, index) => {
          const summary = summarizeGroupResults(
            result.groups[index]?.receipts ?? [],
          );
          return {
            ...job,
            settled: summary.settled,
            errorMessage: summary.errorMessage,
            warning: uncheckedWarning(
              result.groups[index]?.unchecked ?? [],
              result.groups[index]?.paymentHeld ?? false,
            ),
            allUnchecked:
              (result.groups[index]?.unchecked.length ?? 0) ===
              job.receiptCount,
            paymentHeld: result.groups[index]?.paymentHeld ?? false,
          };
        }),
      );

      const successGroups = result.groups.filter(
        (group) =>
          group.unchecked.length === 0 &&
          group.receipts.every(
            (row) => row.payment.ok || isSoftPaymentCode(row.payment.code),
          ),
      );

      if (successGroups.length === 1 && total === 1) {
        const payment = successGroups[0]!.receipts[0]?.payment;
        if (payment?.ok && payment.thresholdMet) {
          toast.success(
            `Payment confirmed — •••• ${successGroups[0]!.receipts[0]?.receipt.parsedCardLast4 ?? "????"}`,
          );
        } else if (payment?.ok && !payment.thresholdMet) {
          toast.success(
            `Partial payment ${payment.paymentSequenceLabel ?? ""} saved`.trim(),
          );
        }
      } else if (successGroups.length > 0) {
        toast.success(
          successGroups.length === 1
            ? `${successGroups[0]!.cardLabel} — ${successGroups[0]!.receiptCount} receipt(s) processed`
            : `${successGroups.length} cards processed`,
        );
      }

      const onlyPayment =
        total === 1 ? result.groups[0]?.receipts[0]?.payment : null;
      if (
        onlyPayment &&
        !onlyPayment.ok &&
        onlyPayment.code === "ai_skipped_no_keys"
      ) {
        toast.error(AI_SKIP_NO_KEYS_MESSAGE);
      }

      const failed = result.groups.find((group) =>
        group.receipts.some(
          (row) => !row.payment.ok && !isSoftPaymentCode(row.payment.code),
        ),
      );
      if (failed) {
        const reason = failed.receipts.find((row) => !row.payment.ok);
        toast.error(
          reason && !reason.payment.ok
            ? reason.payment.reason
            : "Some receipts failed",
        );
      } else {
        options?.onBatchSuccess?.();
      }

      void utils.receipts.list.invalidate();
      void utils.reminders.listDue.invalidate();
      void utils.reminders.status.invalidate();
      void utils.overview.stats.invalidate();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      setCardJobs((prev) =>
        prev.length > 0
          ? prev.map((job) => ({
              ...job,
              settled: "error" as const,
              errorMessage: message,
            }))
          : [
              {
                processId: crypto.randomUUID(),
                cardLabel: total === 1 ? "Receipt" : `${total} receipts`,
                receiptCount: total,
                settled: "error" as const,
                errorMessage: message,
              },
            ],
      );
      toast.error(message);
    } finally {
      setBatchProgress(null);
      setIsUploading(false);
    }
  }

  function triggerFilePicker(dueEntryId?: string) {
    pendingDueEntryIdRef.current = dueEntryId ?? null;
    fileRef.current?.click();
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    const dueEntryId = pendingDueEntryIdRef.current ?? undefined;
    pendingDueEntryIdRef.current = null;
    if (fileList && fileList.length > 1) {
      setPendingBatch({ files: [...fileList], dueEntryId });
    } else if (fileList?.length) {
      void uploadFiles([...fileList], dueEntryId, "separate");
    }
    event.target.value = "";
  }

  function confirmTransactionChoice(mode: ReceiptBatchTransactionMode) {
    if (!pendingBatch) return;
    const batch = pendingBatch;
    setPendingBatch(null);
    void uploadFiles(batch.files, batch.dueEntryId, mode);
  }

  function cancelTransactionChoice() {
    setPendingBatch(null);
  }

  function handleProgressComplete() {
    setProgressOpen(false);
    setCardJobs([]);
    setBatchProgress(null);
  }

  function handleProgressOpenChange(open: boolean) {
    const isPending =
      isUploading ||
      analyzeUploadBatch.isPending ||
      processUploadBatch.isPending;
    const allSucceeded =
      cardJobs.length > 0 && cardJobs.every(isCleanSuccess);

    if (!open && isPending) return;
    if (!open && allSucceeded && progressOpen) return;
    if (!open) {
      handleProgressComplete();
    } else {
      setProgressOpen(open);
    }
  }

  const isPending =
    isUploading || analyzeUploadBatch.isPending || processUploadBatch.isPending;

  return {
    fileRef,
    progressOpen,
    cardJobs,
    batchProgress,
    uploadOptions,
    isPending,
    handleProgressComplete,
    handleProgressOpenChange,
    triggerFilePicker,
    handleFileInputChange,
    uploadFiles,
    transactionChoiceOpen: pendingBatch !== null,
    transactionChoiceCount: pendingBatch?.files.length ?? 0,
    confirmTransactionChoice,
    cancelTransactionChoice,
  };
}
