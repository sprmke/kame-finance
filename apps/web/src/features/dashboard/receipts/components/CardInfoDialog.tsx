"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { CardInfoField } from "../lib/card-info";

type CardInfoDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fields: CardInfoField[];
};

export function CardInfoDialog({
  open,
  onOpenChange,
  fields,
}: CardInfoDialogProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyField(field: CardInfoField) {
    if (!field.copyValue) return;
    try {
      await navigator.clipboard.writeText(field.copyValue);
      setCopiedId(field.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === field.id ? null : current));
      }, 1500);
    } catch {
      toast.error(`Could not copy ${field.label.toLowerCase()}`);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setCopiedId(null);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Card info</DialogTitle>
        </DialogHeader>
        <ul className="divide-y rounded-md border">
          {fields.map((field) => {
            const copied = copiedId === field.id;
            return (
              <li
                key={field.id}
                className="flex items-center gap-3 py-2 pl-3 pr-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">{field.label}</p>
                  <p className="num truncate text-sm font-medium text-foreground">
                    {field.display}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "size-11 shrink-0 text-muted-foreground sm:size-8",
                    copied && "text-success",
                  )}
                  disabled={!field.copyValue}
                  aria-label={
                    copied ? `Copied ${field.label}` : `Copy ${field.label}`
                  }
                  onClick={() => void copyField(field)}
                >
                  {copied ? (
                    <Check aria-hidden />
                  ) : (
                    <Copy aria-hidden />
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
        <p className="sr-only" aria-live="polite">
          {copiedId
            ? `Copied ${fields.find((field) => field.id === copiedId)?.label ?? "field"}`
            : ""}
        </p>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:min-h-0"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
