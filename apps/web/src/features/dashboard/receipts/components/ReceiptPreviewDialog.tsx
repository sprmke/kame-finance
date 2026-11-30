"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, Loader2, Sparkles, Trash2, X } from "lucide-react";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";

import {
  buildReceiptPaymentCoverage,
  coverageBadgeVariant,
  formatReceiptCardTitle,
} from "../lib/receipt-display";
import {
  formatReceiptDate,
  receiptCardLabel,
  receiptFileUrl,
  type ReceiptListItem,
} from "../lib/receipt-utils";
import { ReceiptImageCarousel } from "./ReceiptImageCarousel";
import {
  paymentStatusLabel,
  ReceiptAiVerdictBadge,
} from "./ReceiptAiVerdictBadge";
import { ReceiptValidationChecklist } from "./ReceiptValidationChecklist";

type ReceiptPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receipt: ReceiptListItem | null;
  images?: ReceiptListItem[];
  onDelete?: (receipt: ReceiptListItem) => void;
  onMarkPaid?: (receiptId: string) => void;
  isMarkPaidPending?: boolean;
  onRevalidate?: (receiptId: string) => void;
  isRevalidatePending?: boolean;
};

function formatDueDateYmd(ymd: string | null): string {
  if (!ymd) return "—";
  const date = new Date(`${ymd}T00:00:00`);
  if (Number.isNaN(date.getTime())) return ymd;
  return formatReceiptDate(date);
}

function DetailRow({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "num text-right text-foreground",
          emphasize && "font-medium",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function ReceiptPreviewDialog({
  open,
  onOpenChange,
  receipt,
  images,
  onDelete,
  onMarkPaid,
  isMarkPaidPending,
  onRevalidate,
  isRevalidatePending,
}: ReceiptPreviewDialogProps) {
  const [imageIndex, setImageIndex] = useState(0);

  const slides = images && images.length > 0 ? images : receipt ? [receipt] : [];
  const slideKey = slides.map((slide) => slide.id).join(",");
  const activeImage = slides[imageIndex] ?? slides[0] ?? null;

  useEffect(() => {
    if (!open) return;
    setImageIndex(0);
  }, [open, slideKey]);

  useEffect(() => {
    if (!open || slides.length < 2) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setImageIndex((current) =>
          current === 0 ? slides.length - 1 : current - 1,
        );
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setImageIndex((current) =>
          current === slides.length - 1 ? 0 : current + 1,
        );
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, slides.length]);

  const receiptId = activeImage?.id ?? null;
  const fileUrl = receiptId ? receiptFileUrl(receiptId) : null;
  const title = receipt ? formatReceiptCardTitle(receipt) : "Receipt";
  const coverage = receipt ? buildReceiptPaymentCoverage(receipt) : null;

  const canMarkPaid =
    receipt &&
    receipt.paymentStatus === "pending" &&
    receipt.aiVerdict &&
    receipt.aiVerdict !== "invalid";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[min(94dvh,960px)] max-h-[94dvh] w-[calc(100%-1rem)] max-w-[min(72rem,calc(100vw-1rem))] flex-col gap-0 overflow-hidden p-0 sm:w-full sm:p-0 md:max-h-[calc(100dvh-2rem)] md:w-[calc(100%-2rem)] md:max-w-[min(72rem,calc(100vw-2rem))] md:p-0"
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4 sm:px-5">
          <DialogTitle className="min-w-0 flex-1 truncate text-left text-title leading-none">
            {title}
          </DialogTitle>
          <div className="flex shrink-0 items-center gap-0.5">
            {fileUrl ? (
              <>
                <Button asChild variant="ghost" size="icon" className="size-9 text-muted-foreground">
                  <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink />
                    <span className="sr-only">Open in new tab</span>
                  </a>
                </Button>
                <Button asChild variant="ghost" size="icon" className="size-9 text-muted-foreground">
                  <a href={fileUrl} download={title}>
                    <Download />
                    <span className="sr-only">Download</span>
                  </a>
                </Button>
              </>
            ) : null}
            <DialogClose asChild>
              <Button variant="ghost" size="icon" className="size-9 text-muted-foreground">
                <X />
                <span className="sr-only">Close</span>
              </Button>
            </DialogClose>
          </div>
        </div>

        {receipt ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              <div className="relative h-[min(48dvh,640px)] min-h-0 shrink-0 overflow-hidden border-b bg-muted max-sm:max-h-[48dvh] lg:h-full lg:max-h-full lg:min-h-0 lg:min-w-0 lg:flex-[1.4] lg:border-b-0 lg:border-r dark:bg-navy-900">
                <ReceiptImageCarousel
                  slides={slides}
                  index={imageIndex}
                  onIndexChange={setImageIndex}
                  title={title}
                />
              </div>

              <div className="flex min-h-0 w-full flex-col overflow-y-auto overscroll-contain lg:w-[min(24rem,34%)] lg:max-w-md lg:shrink-0">
                <div className="space-y-6 p-4 sm:p-5">
                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={paymentStatusLabel(receipt.paymentStatus)}
                        variant={
                          receipt.paymentStatus === "marked_paid"
                            ? "success"
                            : "muted"
                        }
                      />
                      <ReceiptAiVerdictBadge
                        verdict={receipt.aiVerdict}
                        compact
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Uploaded{" "}
                      {formatReceiptDate(
                        new Date((activeImage ?? receipt).createdAt),
                      )}
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-eyebrow">Card</h3>
                    <dl className="divide-y border-y">
                      <DetailRow
                        label="Card"
                        value={receiptCardLabel(receipt)}
                      />
                      <DetailRow
                        label="Statement date"
                        value={receipt.statementDate ?? "—"}
                      />
                      <DetailRow
                        label="Due date"
                        value={formatDueDateYmd(receipt.dueDateYmd)}
                      />
                      <DetailRow
                        label="Minimum due"
                        value={receipt.minimumDue ?? "—"}
                      />
                      <DetailRow
                        label="Total due"
                        value={receipt.totalDue ?? "—"}
                        emphasize
                      />
                    </dl>
                  </section>

                  {coverage ? (
                    <section className="space-y-2">
                      <h3 className="text-eyebrow">Payment</h3>
                      <div className="space-y-3 rounded-md border p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="num text-[28px] font-light leading-none tracking-[-0.02em] text-foreground">
                            <span>{coverage.paidLabel}</span>
                            {coverage.totalLabel !== "—" && (
                              <span className="text-sm font-normal tracking-normal text-muted-foreground">
                                {" "}
                                / {coverage.totalLabel}
                              </span>
                            )}
                          </p>
                          <StatusBadge
                            label={coverage.coverageText}
                            variant={coverageBadgeVariant(coverage)}
                          />
                        </div>
                        {coverage.totalDue > 0 && (
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted dark:bg-navy-900">
                            <div
                              className={cn(
                                "h-full rounded-full transition-[width] duration-500 ease-out-quart",
                                coverage.coverageLabel === "full"
                                  ? "bg-success"
                                  : coverage.coverageLabel === "minimum"
                                    ? "bg-primary"
                                    : "bg-destructive",
                              )}
                              style={{ width: `${coverage.progressPercent}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </section>
                  ) : null}

                  <section className="space-y-2">
                    <h3 className="text-eyebrow">AI validation</h3>
                    <ReceiptValidationChecklist
                      receipt={receipt}
                      alwaysExpanded
                    />
                  </section>
                </div>

                {(canMarkPaid && onMarkPaid) || onRevalidate || onDelete ? (
                  <div className="mt-auto flex flex-wrap gap-2 border-t bg-muted/50 px-4 py-3 sm:px-5">
                    {canMarkPaid && onMarkPaid ? (
                      <Button
                        size="sm"
                        disabled={isMarkPaidPending || isRevalidatePending}
                        onClick={() => onMarkPaid(receipt.id)}
                      >
                        Mark paid
                      </Button>
                    ) : null}
                    {onRevalidate ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isRevalidatePending || isMarkPaidPending}
                        onClick={() => onRevalidate(receipt.id)}
                      >
                        {isRevalidatePending ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Sparkles />
                        )}
                        Re-validate with AI
                      </Button>
                    ) : null}
                    {onDelete ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:ml-auto"
                        disabled={isRevalidatePending}
                        onClick={() => onDelete(activeImage ?? receipt)}
                      >
                        <Trash2 />
                        Remove
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
