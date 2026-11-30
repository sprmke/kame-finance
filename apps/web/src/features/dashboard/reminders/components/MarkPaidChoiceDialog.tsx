"use client";

import { CheckCircle2, Upload } from "lucide-react";

import { ChoiceButton } from "@/components/shared/ChoiceButton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  formatDueCardTitle,
  type DueEntryListItem,
} from "../lib/reminder-utils";

type MarkPaidChoiceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: DueEntryListItem | null;
  onUploadReceipt: () => void;
  onMarkWithoutReceipt: () => void;
  disabled?: boolean;
};

export function MarkPaidChoiceDialog({
  open,
  onOpenChange,
  entry,
  onUploadReceipt,
  onMarkWithoutReceipt,
  disabled,
}: MarkPaidChoiceDialogProps) {
  const title = entry ? formatDueCardTitle(entry) : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {entry ? `Mark ${title} as paid?` : "Mark as paid?"}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          <ChoiceButton
            icon={Upload}
            emphasis
            label="Upload receipt"
            onClick={onUploadReceipt}
            disabled={disabled}
          />
          <ChoiceButton
            icon={CheckCircle2}
            label="Mark as done"
            onClick={onMarkWithoutReceipt}
            disabled={disabled}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
