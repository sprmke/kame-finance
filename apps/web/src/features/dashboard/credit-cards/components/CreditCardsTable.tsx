"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import {
  ClickableTableRow,
  TableRowActions,
} from "@/components/shared/ClickableTableRow";
import { TableCard } from "@/components/shared/TableCard";
import { MissingSoaBadge } from "@/components/shared/MissingSoaBadge";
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
import { formatBankIssuer } from "@/lib/db/schema/credit-cards";
import { CardChip } from "@/lib/credit-cards/CardVisual";
import { formatReminderSummary } from "@/lib/reminders/reminder-labels";

export type CreditCardRow = {
  id: string;
  issuer: string;
  last4: string;
  label: string | null;
  color: string | null;
  gmailMonthOffset: number | null;
  reminderWindowDays: number | null;
  reminderIntervalMinutes: number;
  dueDay: number | null;
  statementDay: number | null;
  isActive: boolean;
  soaMissing?: boolean;
  googleAccountLabel?: string | null;
};

type CreditCardsTableProps = {
  cards: CreditCardRow[];
  onEdit: (card: CreditCardRow) => void;
  onDelete: (cardId: string) => void;
};

export function CreditCardsTable({
  cards,
  onEdit,
  onDelete,
}: CreditCardsTableProps) {
  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Card</TableHead>
            <TableHead className="hidden md:table-cell">Bank</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Billing</TableHead>
            <TableHead className="hidden xl:table-cell">Reminders</TableHead>
            <TableHead className="hidden lg:table-cell">Gmail</TableHead>
            <TableHead className="w-[52px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {cards.map((card) => {
            return (
              <ClickableTableRow
                key={card.id}
                onRowClick={() => onEdit(card)}
              >
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    <CardChip issuerId={card.issuer} color={card.color} />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {card.label ?? formatBankIssuer(card.issuer)}
                      </p>
                      <p className="num text-xs text-muted-foreground">
                        •••• {card.last4}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {formatBankIssuer(card.issuer)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      label={card.isActive ? "Active" : "Inactive"}
                      variant={card.isActive ? "success" : "muted"}
                    />
                    {card.soaMissing ? <MissingSoaBadge /> : null}
                  </div>
                </TableCell>
                <TableCell className="num whitespace-nowrap text-sm">
                  {card.statementDay ? `Stmt ${card.statementDay}` : "—"}
                  {card.dueDay ? (
                    <span className="text-muted-foreground">
                      {` · Due ${card.dueDay}`}
                    </span>
                  ) : null}
                </TableCell>
                <TableCell className="hidden whitespace-nowrap text-muted-foreground xl:table-cell">
                  {formatReminderSummary(
                    card.reminderWindowDays,
                    card.reminderIntervalMinutes,
                  )}
                </TableCell>
                <TableCell className="hidden max-w-[200px] truncate text-muted-foreground lg:table-cell">
                  {card.googleAccountLabel ?? "—"}
                </TableCell>
                <TableRowActions>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 text-muted-foreground"
                        aria-label="Card actions"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(card)}>
                        <Pencil className="size-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => onDelete(card.id)}
                      >
                        <Trash2 className="size-4" />
                        Remove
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
