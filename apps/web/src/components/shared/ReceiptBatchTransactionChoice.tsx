"use client";

import { useEffect, useState } from "react";
import { Layers, Receipt } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { ReceiptBatchTransactionMode } from "@/lib/receipts/batch-transaction-mode";
import { cn } from "@/lib/utils/cn";

const OPTIONS: Array<{
  value: ReceiptBatchTransactionMode;
  title: string;
  detail: string;
  icon: typeof Layers;
}> = [
  {
    value: "combined",
    title: "One payment",
    detail: "Count this upload once.",
    icon: Layers,
  },
  {
    value: "separate",
    title: "Separate payments",
    detail: "Each receipt is its own payment.",
    icon: Receipt,
  },
];

type ReceiptBatchTransactionChoiceProps = {
  open: boolean;
  fileCount: number;
  onConfirm: (mode: ReceiptBatchTransactionMode) => void;
  onCancel: () => void;
};

export function ReceiptBatchTransactionChoice({
  open,
  fileCount,
  onConfirm,
  onCancel,
}: ReceiptBatchTransactionChoiceProps) {
  const [mode, setMode] = useState<ReceiptBatchTransactionMode>("combined");
  const [labelCount, setLabelCount] = useState(fileCount);

  useEffect(() => {
    if (open) setMode("combined");
  }, [open]);

  useEffect(() => {
    if (fileCount > 0) setLabelCount(fileCount);
  }, [fileCount]);

  const countLabel = `${labelCount} ${labelCount === 1 ? "receipt" : "receipts"}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="num">
            {countLabel}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Choose one payment for the set, or a payment for each receipt.
          </DialogDescription>
        </DialogHeader>

        <RadioGroup
          value={mode}
          onValueChange={(value) =>
            setMode(value as ReceiptBatchTransactionMode)
          }
          aria-label="How to record these receipts"
          className="gap-2"
        >
          {OPTIONS.map((option) => {
            const selected = mode === option.value;
            const Icon = option.icon;
            return (
              <label
                key={option.value}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3.5 py-3 transition-[border-color,background-color,box-shadow] duration-240 ease-stripe motion-reduce:transition-none touch-manipulation",
                  "focus-within:ring-[3px] focus-within:ring-[hsl(var(--focus-ring))]",
                  selected
                    ? "border-primary bg-accent shadow-[inset_0_0_0_1px_hsl(var(--primary))] dark:border-brand-300 dark:shadow-[inset_0_0_0_1px_hsl(var(--brand-300))]"
                    : "border-border-strong bg-card hover:border-brand-200",
                )}
              >
                <RadioGroupItem
                  value={option.value}
                  id={`receipt-batch-${option.value}`}
                  className="shrink-0"
                />
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-sm",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                  aria-hidden
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {option.title}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {option.detail}
                  </span>
                </span>
              </label>
            );
          })}
        </RadioGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
                        onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
                        onClick={() => onConfirm(mode)}
          >
            Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
