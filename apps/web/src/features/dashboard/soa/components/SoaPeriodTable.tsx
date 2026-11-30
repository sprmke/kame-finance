"use client";

import {
  FileText,
  MoreHorizontal,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";

import {
  ClickableTableRow,
  TableRowActions,
} from "@/components/shared/ClickableTableRow";
import { TableCard } from "@/components/shared/TableCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { formatPhpAmount } from "@/lib/utils/format-money";

import { soaPeriodCardSubtitle, soaPeriodCardTitle } from "../lib/soa-utils";
import { SoaPeriodTypeBadge } from "./SoaPeriodTypeBadge";

export type SoaPeriodRow = {
  id: string;
  label: string;
  mode: string;
  fromMonth: number;
  fromYear: number;
  toMonth: number;
  toYear: number;
  cardCount: number;
  paidCardCount: number;
  totalDue: number;
  nextDueYmd: string | null;
  notifyTelegram: boolean;
  notifySlack: boolean;
  createCalendar: boolean;
  lastRunAt: Date | null;
  withinRangeLabel?: string | null;
};

export function formatSoaPeriodCardsPaid(
  paidCardCount: number,
  cardCount: number,
): string {
  if (cardCount <= 0) return "—";
  return `${paidCardCount} / ${cardCount}`;
}

type SoaPeriodTableProps = {
  periods: SoaPeriodRow[];
  onRerun: (period: SoaPeriodRow) => void;
  onEdit: (periodId: string) => void;
  onDelete: (periodId: string) => void;
};

function formatShortDate(ymd: string | null): string {
  if (!ymd) return "—";
  return new Date(`${ymd}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}

export function SoaPeriodTable({
  periods,
  onRerun,
  onEdit,
  onDelete,
}: SoaPeriodTableProps) {
  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Period</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Cards</TableHead>
            <TableHead className="text-right">Outstanding</TableHead>
            <TableHead>Next due</TableHead>
            <TableHead>Channels</TableHead>
            <TableHead className="w-[52px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {periods.map((period) => {
            const title = soaPeriodCardTitle(period);
            const subtitle = soaPeriodCardSubtitle(period);

            return (
              <ClickableTableRow
                key={period.id}
                href={ROUTES.dashboard.soaPeriod(period.id)}
              >
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-accent text-accent-foreground">
                    <FileText className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <span
                      className="line-clamp-2 text-sm font-medium leading-snug text-foreground"
                      title={title}
                    >
                      {title}
                    </span>
                    {subtitle ? (
                      <p
                        className="mt-0.5 line-clamp-1 text-xs leading-4 text-muted-foreground"
                        title={subtitle}
                      >
                        {subtitle}
                      </p>
                    ) : null}
                  </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SoaPeriodTypeBadge
                      mode={period.mode}
                      withinRangeLabel={period.withinRangeLabel}
                    />
                  </div>
                </TableCell>
                <TableCell
                  className="num text-right text-foreground"
                  title={`${period.paidCardCount} of ${period.cardCount} paid`}
                >
                  {formatSoaPeriodCardsPaid(
                    period.paidCardCount,
                    period.cardCount,
                  )}
                </TableCell>
                <TableCell className="num text-right text-foreground">
                  {formatPhpAmount(period.totalDue)}
                </TableCell>
                <TableCell>{formatShortDate(period.nextDueYmd)}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {period.notifyTelegram && (
                      <StatusBadge label="TG" variant="muted" />
                    )}
                    {period.notifySlack && (
                      <StatusBadge label="Slack" variant="muted" />
                    )}
                    {period.createCalendar && (
                      <StatusBadge label="Cal" variant="muted" />
                    )}
                    {!period.notifyTelegram &&
                      !period.notifySlack &&
                      !period.createCalendar && (
                        <span className="text-muted-foreground">—</span>
                      )}
                  </div>
                </TableCell>
                <TableRowActions>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 text-muted-foreground"
                        aria-label="Period actions"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onRerun(period)}>
                        <Play className="size-4" />
                        Re-run
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEdit(period.id)}>
                        <Pencil className="size-4" />
                        Edit settings
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => onDelete(period.id)}
                      >
                        <Trash2 className="size-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableRowActions>
              </ClickableTableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableCard>
  );
}
