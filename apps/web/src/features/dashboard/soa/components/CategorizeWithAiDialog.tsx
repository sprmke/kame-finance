"use client";

import { ListChecks, Sparkles } from "lucide-react";

import { ChoiceButton } from "@/components/shared/ChoiceButton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { AiCategorizeScope } from "@/lib/transactions/ai-categorize-payload";

export type { AiCategorizeScope };

type CategorizeWithAiDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unknownCount: number;
  allEligibleCount: number;
  onSelectScope: (scope: AiCategorizeScope) => void;
  isPending?: boolean;
};

export function CategorizeWithAiDialog({
  open,
  onOpenChange,
  unknownCount,
  allEligibleCount,
  onSelectScope,
  isPending,
}: CategorizeWithAiDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Categorize with AI</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          <ChoiceButton
            icon={Sparkles}
            emphasis
            label="Cannot analyze only"
            meta={unknownCount > 0 ? unknownCount : undefined}
            disabled={isPending || unknownCount === 0}
            onClick={() => onSelectScope("unknown_only")}
          />
          <ChoiceButton
            icon={ListChecks}
            label="All transactions"
            meta={allEligibleCount > 0 ? allEligibleCount : undefined}
            disabled={isPending || allEligibleCount === 0}
            onClick={() => onSelectScope("all")}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
