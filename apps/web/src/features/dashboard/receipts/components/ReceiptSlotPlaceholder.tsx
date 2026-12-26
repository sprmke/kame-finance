"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileText,
  MoreVertical,
  SkipForward,
  Upload,
} from "lucide-react";

import {
  MISSING_SOA_DETAIL,
  MISSING_SOA_LABEL,
} from "@/components/shared/MissingSoaBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CardChip } from "@/lib/credit-cards/CardVisual";
import { cn } from "@/lib/utils/cn";

import { formatReceiptDueDate } from "../lib/receipt-utils";
import type { ReceiptSlot } from "../lib/receipt-slots";

type ReceiptSlotPlaceholderProps = {
  slot: ReceiptSlot;
  emphasizePeriod?: boolean;
  onViewSoa: (slot: ReceiptSlot) => void;
  onUpload: (slot: ReceiptSlot) => void;
  onCardInfo: (slot: ReceiptSlot) => void;
  onSkip?: (slot: ReceiptSlot) => void;
  onUnskip?: (slot: ReceiptSlot) => void;
  uploadDisabled?: boolean;
};

export function ReceiptSlotPlaceholder({
  slot,
  emphasizePeriod = false,
  onViewSoa,
  onUpload,
  onCardInfo,
  onSkip,
  onUnskip,
  uploadDisabled,
}: ReceiptSlotPlaceholderProps) {
  const dueDate = formatReceiptDueDate(slot.dueDateYmd);
  const heading = emphasizePeriod ? slot.periodLabel : slot.label;
  const hasSoa = Boolean(slot.statementId);
  const statusLabel = slot.skipped
    ? "Skipped"
    : slot.soaMissing
      ? MISSING_SOA_LABEL
      : slot.paid
        ? "Paid"
        : hasSoa
          ? "Pending"
          : "SOA not yet available";
  const canSkip = Boolean(onSkip && slot.dueEntryId && !slot.paid && !hasSoa);
  const canUnskip = Boolean(onUnskip && slot.dueEntryId && slot.skipped);
  const amount =
    slot.totalDue && slot.totalDue !== "—" ? slot.totalDue : null;
  const minimum =
    slot.minimumDue && slot.minimumDue !== "—" ? slot.minimumDue : null;

  return (
    <Card className="group relative flex flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-border-strong hover:shadow-sm">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2 z-10 size-11 text-muted-foreground sm:size-8"
            aria-label="Card actions"
          >
            <MoreVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="min-h-11 sm:min-h-0"
            onSelect={() => onCardInfo(slot)}
          >
            <CreditCard className="size-4" />
            Card info
          </DropdownMenuItem>
          {canSkip ? (
            <DropdownMenuItem
              className="min-h-11 sm:min-h-0"
              onSelect={() => onSkip?.(slot)}
            >
              <SkipForward className="size-4" />
              Skip
            </DropdownMenuItem>
          ) : null}
          {canUnskip ? (
            <DropdownMenuItem
              className="min-h-11 sm:min-h-0"
              onSelect={() => onUnskip?.(slot)}
            >
              Unskip
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <SlotFace
        interactive={hasSoa}
        onOpen={() => onViewSoa(slot)}
        ariaLabel={`View SOA for ${slot.label}, ${slot.periodLabel}. ${statusLabel}.`}
      >
        <div className="flex w-[5.5rem] shrink-0 p-3 pr-0 sm:w-24">
          <div
            className={cn(
              "flex w-full flex-col items-center justify-center gap-1.5 rounded-sm border px-1 text-center",
              slot.paid && !slot.skipped
                ? "border-transparent bg-tone-success-bg/70 text-tone-success-fg"
                : slot.skipped
                  ? "border-transparent bg-muted text-muted-foreground"
                  : slot.soaMissing
                    ? "border-transparent bg-tone-orange-bg text-tone-orange-fg"
                    : "border-dashed border-border-strong bg-muted/50 text-quiet",
            )}
          >
            {slot.paid && !slot.skipped ? (
              <CheckCircle2 className="size-5" aria-hidden />
            ) : (
              <FileText className="size-5" aria-hidden />
            )}
            <span className="text-[11px] font-medium leading-tight">
              {statusLabel}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-3 pr-12">
          <div className="flex min-w-0 items-center gap-2.5">
            <CardChip
              issuerId={slot.issuerId}
              color={slot.color}
              className="h-5 w-7"
            />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-medium leading-snug text-foreground">
                {heading}
              </h3>
              <p className="num truncate text-xs text-muted-foreground">
                {emphasizePeriod
                  ? `${slot.label} •••• ${slot.cardLast4}`
                  : `•••• ${slot.cardLast4}`}
              </p>
            </div>
          </div>

          <div className="mt-auto space-y-1">
            {amount ? (
              <p className="num text-xl font-light leading-none tracking-[-0.01em] text-foreground">
                {amount}
              </p>
            ) : null}
            {dueDate || minimum ? (
              <p className="num flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                {dueDate ? <span>Due {dueDate}</span> : null}
                {minimum ? <span>Min {minimum}</span> : null}
              </p>
            ) : null}
          </div>
        </div>
      </SlotFace>

      {slot.soaMissing ? (
        <p className="flex items-start gap-1.5 px-3 pb-3 text-xs text-tone-orange-fg">
          <AlertTriangle className="mt-px size-3 shrink-0" />
          {MISSING_SOA_DETAIL}
        </p>
      ) : null}

      <div className="mt-auto flex gap-2 border-t bg-muted/50 p-2.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 flex-1 sm:min-h-8"
          disabled={!hasSoa}
          aria-label={
            hasSoa
              ? `View SOA for ${slot.label}`
              : "SOA not yet available"
          }
          onClick={() => onViewSoa(slot)}
        >
          <FileText />
          SOA
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 flex-1 sm:min-h-8"
          disabled={uploadDisabled}
          onClick={() => onUpload(slot)}
        >
          <Upload />
          Upload
        </Button>
      </div>
    </Card>
  );
}

function SlotFace({
  interactive,
  onOpen,
  ariaLabel,
  children,
}: {
  interactive: boolean;
  onOpen: () => void;
  ariaLabel: string;
  children: ReactNode;
}) {
  const className =
    "flex min-h-[8rem] w-full items-stretch text-left";

  if (!interactive) {
    return <div className={className}>{children}</div>;
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        className,
        "transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-[hsl(var(--focus-ring))]",
      )}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}
