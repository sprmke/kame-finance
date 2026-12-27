"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronDown,
  CreditCard,
  HelpCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardPageHeader } from "@/components/shared/DashboardPageHeader";
import { PageActionBar } from "@/components/shared/PageActionBar";
import { EmptyState } from "@/components/shared/EmptyState";
import { GoogleAccountSelect } from "@/components/shared/GoogleAccountSelect";
import { ListViewToolbar } from "@/components/shared/ListViewToolbar";
import { ViewModeLayout } from "@/components/shared/ViewModeLayout";
import { CreditCardFormDialogSkeleton } from "@/components/shared/skeletons";
import { MissingSoaBadge } from "@/components/shared/MissingSoaBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";
import { touchHitArea } from "@/lib/utils/touch-target";
import { normalizeCardLast4 } from "@/lib/due/normalize";
import { useListPagination } from "@/lib/hooks/use-list-pagination";
import {
  CARD_NETWORK_LABELS,
  CARD_NETWORKS,
  DEFAULT_CARD_COLORS,
  DEFAULT_SOA_SUBJECTS,
  defaultSoaSubject,
  normalizeSoaSubject,
  DEFAULT_REMINDER_INTERVAL_MINUTES,
  formatBankIssuer,
  normalizeBankIssuer,
  normalizeCardColor,
  normalizeCardNetwork,
  normalizeReminderIntervalMinutes,
  REMINDER_INTERVALS,
  type BankIssuer,
  type CardNetwork,
  type ReminderIntervalMinutes,
} from "@/lib/db/schema/credit-cards";

import {
  DEFAULT_REMINDER_WINDOW_DAYS,
  formatReminderSummary,
} from "@/lib/reminders/reminder-labels";
import { BankIssuerSelect } from "./BankIssuerSelect";
import { CreditCardsTable } from "./CreditCardsTable";
import { CardColorPicker } from "./CardColorPicker";
import { CreditCardsLoadingView } from "./CreditCardsLoadingView";
import { useHasHydrated } from "@/hooks/use-has-hydrated";
import { useGoogleLinkCallback } from "@/hooks/use-google-link-callback";
import { usePersistedViewMode } from "@/hooks/use-persisted-view-mode";
import { CardChip, CardFace } from "@/lib/credit-cards/CardVisual";
import {
  clearAddCardDraft,
  loadAddCardDraft,
  saveAddCardDraft,
  type AddCardDraft,
} from "@/lib/credit-cards/add-card-draft";

const DEFAULT_WINDOW = DEFAULT_REMINDER_WINDOW_DAYS;

export function CreditCardsPage() {
  const hasHydrated = useHasHydrated();
  const utils = api.useUtils();
  const { data: cards, isLoading } = api.creditCards.list.useQuery();
  const { viewMode, setViewMode } = usePersistedViewMode(
    "kame-finance:credit-cards-view-mode",
  );
  const pagination = useListPagination(cards ?? [], 7);

  const create = api.creditCards.create.useMutation({
    onSuccess: () => {
      toast.success("Card added");
      clearAddCardDraft();
      void utils.creditCards.list.invalidate();
      void utils.overview.stats.invalidate();
      setAddOpen(false);
      resetForm();
    },
    onError: (e) => toast.error(e.message),
  });

  const update = api.creditCards.update.useMutation({
    onSuccess: (_data, variables) => {
      toast.success("Card updated");
      void utils.creditCards.list.invalidate();
      void utils.creditCards.get.invalidate({ id: variables.id });
      setEditOpen(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = api.creditCards.delete.useMutation({
    onSuccess: () => {
      toast.success("Card removed");
      void utils.creditCards.list.invalidate();
      void utils.overview.stats.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [issuer, setIssuer] = useState<BankIssuer>("bpi");
  const [label, setLabel] = useState("");
  const [fullPan, setFullPan] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [statementDay, setStatementDay] = useState("");
  const [contactLine, setContactLine] = useState("");
  const [pdfPassword, setPdfPassword] = useState("");
  const [gmailMonthOffset, setGmailMonthOffset] = useState("0");
  const [reminderWindowDays, setReminderWindowDays] = useState("");
  const [reminderIntervalMinutes, setReminderIntervalMinutes] =
    useState<ReminderIntervalMinutes>(DEFAULT_REMINDER_INTERVAL_MINUTES);
  const [notes, setNotes] = useState("");
  const [soaSubject, setSoaSubject] = useState(defaultSoaSubject("bpi"));
  const [color, setColor] = useState(DEFAULT_CARD_COLORS.bpi);
  const [cardNetwork, setCardNetwork] = useState<CardNetwork | null>(null);
  const [googleAccountId, setGoogleAccountId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formPopulatedForId, setFormPopulatedForId] = useState<string | null>(
    null,
  );
  const [formSessionKey, setFormSessionKey] = useState(0);

  const { data: editingCard, isLoading: isLoadingEdit } =
    api.creditCards.get.useQuery(
      { id: editingId! },
      {
        enabled: !!editingId && editOpen,
        staleTime: 0,
      },
    );

  const editFormReady =
    !!editingId &&
    !!editingCard &&
    editingCard.id === editingId &&
    !isLoadingEdit &&
    formPopulatedForId === editingId;

  useEffect(() => {
    if (!editingCard || editingCard.id !== editingId) return;
    setIssuer(normalizeBankIssuer(editingCard.issuer));
    setLabel(editingCard.label ?? "");
    setFullPan(editingCard.fullPan ?? "");
    setDueDay(editingCard.dueDay != null ? String(editingCard.dueDay) : "");
    setStatementDay(
      editingCard.statementDay != null ? String(editingCard.statementDay) : "",
    );
    setContactLine(editingCard.contactLine ?? "");
    setPdfPassword(editingCard.pdfPassword);
    setGmailMonthOffset(String(editingCard.gmailMonthOffset ?? 0));
    setReminderWindowDays(
      editingCard.reminderWindowDays != null
        ? String(editingCard.reminderWindowDays)
        : "",
    );
    setReminderIntervalMinutes(
      normalizeReminderIntervalMinutes(editingCard.reminderIntervalMinutes),
    );
    setNotes(editingCard.notes ?? "");
    setSoaSubject(
      normalizeSoaSubject(
        editingCard.soaSubject,
        normalizeBankIssuer(editingCard.issuer),
      ),
    );
    setColor(
      normalizeCardColor(
        editingCard.color,
        normalizeBankIssuer(editingCard.issuer),
      ) ?? DEFAULT_CARD_COLORS.bpi,
    );
    setCardNetwork(normalizeCardNetwork(editingCard.cardNetwork));
    setGoogleAccountId(editingCard.googleAccountId ?? null);
    if (editingCard.secretsUnavailable) {
      toast.error("PDF password could not be decrypted. Re-enter it and save.");
    }
    setFormPopulatedForId(editingId);
  }, [editingCard, editingId]);

  function resetForm() {
    setIssuer("bpi");
    setLabel("");
    setFullPan("");
    setDueDay("");
    setStatementDay("");
    setContactLine("");
    setPdfPassword("");
    setGmailMonthOffset("0");
    setReminderWindowDays("");
    setReminderIntervalMinutes(DEFAULT_REMINDER_INTERVAL_MINUTES);
    setNotes("");
    setSoaSubject(defaultSoaSubject("bpi"));
    setColor(DEFAULT_CARD_COLORS.bpi);
    setCardNetwork(null);
    setGoogleAccountId(null);
  }

  function currentAddCardDraft(): AddCardDraft {
    return {
      issuer,
      label,
      fullPan,
      dueDay,
      statementDay,
      contactLine,
      pdfPassword,
      gmailMonthOffset,
      reminderWindowDays,
      reminderIntervalMinutes,
      notes,
      soaSubject,
      color,
      cardNetwork,
      googleAccountId,
    };
  }

  function applyAddCardDraft(draft: AddCardDraft) {
    setIssuer(draft.issuer);
    setLabel(draft.label);
    setFullPan(draft.fullPan);
    setDueDay(draft.dueDay ?? "");
    setStatementDay(draft.statementDay ?? "");
    setContactLine(draft.contactLine);
    setPdfPassword(draft.pdfPassword);
    setGmailMonthOffset(draft.gmailMonthOffset);
    setReminderWindowDays(draft.reminderWindowDays);
    setReminderIntervalMinutes(draft.reminderIntervalMinutes);
    setNotes(draft.notes);
    setSoaSubject(draft.soaSubject);
    setColor(draft.color);
    setCardNetwork(normalizeCardNetwork(draft.cardNetwork));
    setGoogleAccountId(draft.googleAccountId);
  }

  function persistAddCardDraftBeforeConnect() {
    saveAddCardDraft(currentAddCardDraft());
  }

  function resolveLast4(fallbackLast4?: string): string {
    const panDigits = fullPan.replace(/\D/g, "");
    if (panDigits.length >= 4) {
      return normalizeCardLast4(fullPan);
    }
    if (fallbackLast4) {
      return normalizeCardLast4(fallbackLast4);
    }
    return "";
  }

  function formPayload(fallbackLast4?: string) {
    const windowDays = reminderWindowDays.trim()
      ? Number(reminderWindowDays)
      : null;
    return {
      issuer,
      last4: resolveLast4(fallbackLast4),
      label: label || undefined,
      fullPan: fullPan || undefined,
      dueDay: Number(dueDay),
      statementDay: Number(statementDay),
      contactLine: contactLine || undefined,
      gmailMonthOffset: Number(gmailMonthOffset) || 0,
      reminderWindowDays: windowDays,
      reminderIntervalMinutes,
      notes: notes || undefined,
      soaSubject: normalizeSoaSubject(soaSubject, issuer),
      color: normalizeCardColor(color, issuer),
      cardNetwork,
      googleAccountId,
    };
  }

  function submitCreate() {
    const payload = formPayload();
    if (payload.last4.length !== 4) {
      toast.error("Enter a full card number with at least 4 digits");
      return;
    }
    if (
      !Number.isInteger(payload.dueDay) ||
      payload.dueDay < 1 ||
      payload.dueDay > 31
    ) {
      toast.error("Enter a due date from 1 to 31");
      return;
    }
    if (
      !Number.isInteger(payload.statementDay) ||
      payload.statementDay < 1 ||
      payload.statementDay > 31
    ) {
      toast.error("Enter a statement date from 1 to 31");
      return;
    }
    create.mutate({ ...payload, pdfPassword });
  }

  function submitUpdate(cardId: string, fallbackLast4: string) {
    const payload = formPayload(fallbackLast4);
    if (payload.last4.length !== 4) {
      toast.error("Enter a full card number with at least 4 digits");
      return;
    }
    if (
      !Number.isInteger(payload.dueDay) ||
      payload.dueDay < 1 ||
      payload.dueDay > 31
    ) {
      toast.error("Enter a due date from 1 to 31");
      return;
    }
    if (
      !Number.isInteger(payload.statementDay) ||
      payload.statementDay < 1 ||
      payload.statementDay > 31
    ) {
      toast.error("Enter a statement date from 1 to 31");
      return;
    }
    update.mutate({
      id: cardId,
      ...payload,
      ...(pdfPassword ? { pdfPassword } : {}),
    });
  }

  function openEdit(cardId: string) {
    setFormPopulatedForId(null);
    setFormSessionKey((key) => key + 1);
    setEditingId(cardId);
    setEditOpen(true);
  }

  useGoogleLinkCallback({
    onSuccess: (accountId) => {
      void utils.creditCards.list.invalidate();
      const editId =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("edit")
          : null;
      if (editId) {
        void utils.creditCards.get.invalidate({ id: editId });
      }
      if (accountId) {
        setGoogleAccountId(accountId);
      }
    },
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");
    const addReturn = params.get("add");

    if (addReturn === "1") {
      setAddOpen(true);
      setFormSessionKey((key) => key + 1);
      const draft = loadAddCardDraft();
      if (draft) {
        applyAddCardDraft(draft);
        clearAddCardDraft();
      }
      params.delete("add");
    }

    if (editId) {
      openEdit(editId);
      params.delete("edit");
    }

    if (addReturn === "1" || editId) {
      const next = `${window.location.pathname}${
        params.toString() ? `?${params.toString()}` : ""
      }`;
      window.history.replaceState({}, "", next);
    }
  }, []);

  if (!hasHydrated || (isLoading && cards === undefined)) {
    return <CreditCardsLoadingView viewMode={viewMode} />;
  }

  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="Credit cards"
        inlineActions
        actions={
          <PageActionBar
            className="w-auto"
            primary={
          <Dialog
            open={addOpen}
            onOpenChange={(open) => {
              setAddOpen(open);
              if (open) {
                resetForm();
                setFormSessionKey((key) => key + 1);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button>Add card</Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle>Add credit card</DialogTitle>
              </DialogHeader>
              <CardForm
                key={`add-${formSessionKey}`}
                issuer={issuer}
                setIssuer={setIssuer}
                label={label}
                setLabel={setLabel}
                fullPan={fullPan}
                setFullPan={setFullPan}
                fullPanRequired
                dueDay={dueDay}
                setDueDay={setDueDay}
                statementDay={statementDay}
                setStatementDay={setStatementDay}
                contactLine={contactLine}
                setContactLine={setContactLine}
                pdfPassword={pdfPassword}
                setPdfPassword={setPdfPassword}
                gmailMonthOffset={gmailMonthOffset}
                setGmailMonthOffset={setGmailMonthOffset}
                reminderWindowDays={reminderWindowDays}
                setReminderWindowDays={setReminderWindowDays}
                reminderIntervalMinutes={reminderIntervalMinutes}
                setReminderIntervalMinutes={setReminderIntervalMinutes}
                notes={notes}
                setNotes={setNotes}
                soaSubject={soaSubject}
                setSoaSubject={setSoaSubject}
                color={color}
                setColor={setColor}
                cardNetwork={cardNetwork}
                setCardNetwork={setCardNetwork}
                googleAccountId={googleAccountId}
                setGoogleAccountId={setGoogleAccountId}
                onBeforeConnectOtherGmail={persistAddCardDraftBeforeConnect}
                onSubmit={submitCreate}
                pending={create.isPending}
                submitLabel="Add card"
              />
            </DialogContent>
          </Dialog>
            }
          />
        }
      />

      {!cards?.length ? (
        <EmptyState
          icon={<CreditCard />}
          title="No cards configured"
          message="Add your first credit card to start running SOA and due reminders."
        />
      ) : (
        <>
          <ListViewToolbar
            total={pagination.total}
            itemLabel="cards"
            page={pagination.page}
            pageCount={pagination.pageCount}
            rangeStart={pagination.rangeStart}
            rangeEnd={pagination.rangeEnd}
            hasMultiplePages={pagination.hasMultiplePages}
            onPageChange={pagination.setPage}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />
          <ViewModeLayout
            viewMode={viewMode}
            table={
              <CreditCardsTable
                cards={pagination.items}
                onEdit={(card) => openEdit(card.id)}
                onDelete={setDeleteId}
              />
            }
            grid={
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pagination.items.map((card) => (
                  <Card
                    key={card.id}
                    className="group flex flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-border-strong hover:shadow-sm"
                  >
                    <div className="p-3 pb-0">
                      <CardFace
                        issuerId={card.issuer}
                        color={card.color}
                        title={card.label ?? formatBankIssuer(card.issuer)}
                        subtitle={formatBankIssuer(card.issuer)}
                        last4={card.last4}
                        corner={
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className="-mr-1.5 -mt-1.5 flex size-8 shrink-0 max-lg:size-11 items-center justify-center rounded-sm text-current opacity-80 transition hover:bg-white/15 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                                aria-label="Card actions"
                              >
                                <MoreHorizontal className="size-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => openEdit(card.id)}
                              >
                                <Pencil />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeleteId(card.id)}
                              >
                                <Trash2 />
                                Remove
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        }
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
                      <StatusBadge
                        label={card.isActive ? "Active" : "Inactive"}
                        variant={card.isActive ? "success" : "muted"}
                      />
                      {card.soaMissing ? <MissingSoaBadge /> : null}
                      {(card.gmailMonthOffset ?? 0) !== 0 ? (
                        <StatusBadge
                          label={`Statement month +${card.gmailMonthOffset}`}
                          variant="muted"
                        />
                      ) : null}
                    </div>
                    <dl className="flex-1 divide-y px-4 py-2 text-sm">
                      <div className="flex items-baseline justify-between gap-4 py-2">
                        <dt className="text-muted-foreground">Billing</dt>
                        <dd className="num text-right">
                          {card.statementDay || card.dueDay ? (
                            <>
                              {card.statementDay
                                ? `Stmt ${card.statementDay}`
                                : null}
                              {card.statementDay && card.dueDay ? " · " : null}
                              {card.dueDay
                                ? `Due ${card.dueDay}`
                                : "Due not set"}
                            </>
                          ) : (
                            "Not set"
                          )}
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-4 py-2">
                        <dt className="text-muted-foreground">Reminders</dt>
                        <dd className="min-w-0 text-right">
                          {formatReminderSummary(
                            card.reminderWindowDays,
                            card.reminderIntervalMinutes,
                          )}
                        </dd>
                      </div>
                      {card.googleAccountLabel ? (
                        <div className="hidden items-baseline justify-between gap-4 py-2 sm:flex">
                          <dt className="text-muted-foreground">Gmail</dt>
                          <dd className="min-w-0 truncate text-right">
                            {card.googleAccountLabel}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                    <div className="hidden border-t bg-muted/50 px-4 py-2.5 sm:block">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-2"
                        onClick={() => openEdit(card.id)}
                      >
                        <Pencil />
                        Edit card
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            }
          />
        </>
      )}

      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) {
            setEditingId(null);
            setFormPopulatedForId(null);
            resetForm();
          }
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit card</DialogTitle>
          </DialogHeader>
          {editFormReady ? (
            editingId && (
              <CardForm
                key={`edit-${editingId}-${formSessionKey}`}
                issuer={issuer}
                setIssuer={setIssuer}
                label={label}
                setLabel={setLabel}
                fullPan={fullPan}
                setFullPan={setFullPan}
                dueDay={dueDay}
                setDueDay={setDueDay}
                statementDay={statementDay}
                setStatementDay={setStatementDay}
                contactLine={contactLine}
                setContactLine={setContactLine}
                pdfPassword={pdfPassword}
                setPdfPassword={setPdfPassword}
                gmailMonthOffset={gmailMonthOffset}
                setGmailMonthOffset={setGmailMonthOffset}
                reminderWindowDays={reminderWindowDays}
                setReminderWindowDays={setReminderWindowDays}
                reminderIntervalMinutes={reminderIntervalMinutes}
                setReminderIntervalMinutes={setReminderIntervalMinutes}
                notes={notes}
                setNotes={setNotes}
                soaSubject={soaSubject}
                setSoaSubject={setSoaSubject}
                color={color}
                setColor={setColor}
                cardNetwork={cardNetwork}
                setCardNetwork={setCardNetwork}
                googleAccountId={googleAccountId}
                setGoogleAccountId={setGoogleAccountId}
                creditCardId={editingId}
                passwordOptional
                onSubmit={() => submitUpdate(editingId, editingCard.last4)}
                pending={update.isPending}
                submitLabel="Save changes"
              />
            )
          ) : (
            <CreditCardFormDialogSkeleton />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Remove this card?"
        description="SOA history is kept, but this card will no longer be used for new runs."
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={() => {
          if (deleteId) remove.mutate({ id: deleteId });
          setDeleteId(null);
        }}
      />
    </div>
  );
}

const GMAIL_MONTH_OFFSET_HINT =
  "Shifts which calendar month Gmail searches for the SOA email. Use -1 if your bank sends the statement in the previous month. Leave 0 for most banks.";

function FieldLabelWithHint({
  htmlFor,
  label,
  hint,
}: {
  htmlFor?: string;
  label: string;
  hint: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={cn(
                touchHitArea,
                "inline-flex rounded-sm transition-colors text-muted-foreground hover:text-foreground",
              )}
              aria-label={`About ${label}`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            className="max-w-xs text-xs leading-relaxed"
          >
            {hint}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

function CardForm({
  issuer,
  setIssuer,
  label,
  setLabel,
  fullPan,
  setFullPan,
  fullPanRequired = false,
  dueDay,
  setDueDay,
  statementDay,
  setStatementDay,
  contactLine,
  setContactLine,
  pdfPassword,
  setPdfPassword,
  gmailMonthOffset,
  setGmailMonthOffset,
  reminderWindowDays,
  setReminderWindowDays,
  reminderIntervalMinutes,
  setReminderIntervalMinutes,
  notes,
  setNotes,
  soaSubject,
  setSoaSubject,
  color,
  setColor,
  cardNetwork,
  setCardNetwork,
  googleAccountId,
  setGoogleAccountId,
  creditCardId,
  onBeforeConnectOtherGmail,
  passwordOptional,
  onSubmit,
  pending,
  submitLabel,
}: {
  issuer: BankIssuer;
  setIssuer: (v: BankIssuer) => void;
  label: string;
  setLabel: (v: string) => void;
  fullPan: string;
  setFullPan: (v: string) => void;
  fullPanRequired?: boolean;
  dueDay: string;
  setDueDay: (v: string) => void;
  statementDay: string;
  setStatementDay: (v: string) => void;
  contactLine: string;
  setContactLine: (v: string) => void;
  pdfPassword: string;
  setPdfPassword: (v: string) => void;
  gmailMonthOffset: string;
  setGmailMonthOffset: (v: string) => void;
  reminderWindowDays: string;
  setReminderWindowDays: (v: string) => void;
  reminderIntervalMinutes: ReminderIntervalMinutes;
  setReminderIntervalMinutes: (v: ReminderIntervalMinutes) => void;
  notes: string;
  setNotes: (v: string) => void;
  soaSubject: string;
  setSoaSubject: (v: string) => void;
  color: string;
  setColor: (v: string) => void;
  cardNetwork: CardNetwork | null;
  setCardNetwork: (v: CardNetwork | null) => void;
  googleAccountId: string | null;
  setGoogleAccountId: (v: string | null) => void;
  creditCardId?: string | null;
  onBeforeConnectOtherGmail?: () => void;
  passwordOptional?: boolean;
  onSubmit: () => void;
  pending: boolean;
  submitLabel: string;
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const idSuffix = creditCardId ?? "add";
  const previewLast4 = fullPan.replace(/\D/g, "").slice(-4);

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex items-center gap-3 rounded-md border bg-muted/50 p-3">
        <CardChip issuerId={issuer} color={color} className="h-8 w-12" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">
            {label || formatBankIssuer(issuer)}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {formatBankIssuer(issuer)}
          </p>
        </div>
        <span className="num text-sm text-muted-foreground">
          •••• {previewLast4.padStart(4, "•")}
        </span>
      </div>

      <FormSection title="Card">
        <GoogleAccountSelect
          value={googleAccountId}
          onChange={setGoogleAccountId}
          creditCardId={creditCardId}
          onBeforeConnect={onBeforeConnectOtherGmail}
          id={`google-account-${idSuffix}`}
        />
        <div className="space-y-1.5">
          <Label htmlFor={`bank-${idSuffix}`}>Bank</Label>
          <BankIssuerSelect
            id={`bank-${idSuffix}`}
            value={issuer}
            onValueChange={(next) => {
              setIssuer(next);
              setSoaSubject(defaultSoaSubject(next));
              setColor(DEFAULT_CARD_COLORS[next]);
            }}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`label-${idSuffix}`}>Label</Label>
            <Input
              id={`label-${idSuffix}`}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`pan-${idSuffix}`}>Full card number</Label>
            <Input
              id={`pan-${idSuffix}`}
              className="num"
              value={fullPan}
              onChange={(e) => setFullPan(e.target.value)}
              placeholder="4532 XXXX XXXX 9012"
              required={fullPanRequired}
            />
          </div>
        </div>
      </FormSection>

      <FormSection title="Billing cycle">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor={`statement-day-${idSuffix}`}>Statement date</Label>
            <Input
              id={`statement-day-${idSuffix}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={statementDay}
              onChange={(e) => setStatementDay(e.target.value)}
              placeholder="Day of month"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`due-day-${idSuffix}`}>Due date</Label>
            <Input
              id={`due-day-${idSuffix}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              placeholder="Day of month"
              required
            />
          </div>
        </div>
      </FormSection>

      <FormSection title="Statement email">
        <div className="space-y-1.5">
          <Label htmlFor={`soa-subject-${idSuffix}`}>SOA subject</Label>
          <Input
            id={`soa-subject-${idSuffix}`}
            value={soaSubject}
            onChange={(e) => setSoaSubject(e.target.value)}
            placeholder={DEFAULT_SOA_SUBJECTS[issuer]}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`pdf-password-${idSuffix}`}>PDF password</Label>
          <PasswordInput
            id={`pdf-password-${idSuffix}`}
            value={pdfPassword}
            onChange={(e) => setPdfPassword(e.target.value)}
            required={!passwordOptional}
          />
        </div>
      </FormSection>

      <div className="rounded-md border">
        <button
          type="button"
          className="flex h-11 w-full items-center justify-between gap-3 rounded-md px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]"
          onClick={() => setAdvancedOpen((open) => !open)}
          aria-expanded={advancedOpen}
        >
          {advancedOpen ? "Hide advanced settings" : "Show advanced settings"}
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-200",
              advancedOpen && "rotate-180",
            )}
          />
        </button>

        {advancedOpen ? (
          <div className="space-y-4 border-t p-4 motion-safe:animate-fade-in">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`card-type-${idSuffix}`}>Card type</Label>
                <Select
                  value={cardNetwork ?? "unset"}
                  onValueChange={(value) =>
                    setCardNetwork(
                      value === "unset" ? null : (value as CardNetwork),
                    )
                  }
                >
                  <SelectTrigger id={`card-type-${idSuffix}`}>
                    <SelectValue placeholder="Not set" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unset">Not set</SelectItem>
                    {CARD_NETWORKS.map((network) => (
                      <SelectItem key={network} value={network}>
                        {CARD_NETWORK_LABELS[network]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Color</Label>
                <CardColorPicker value={color} onChange={setColor} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`contact-line-${idSuffix}`}>Contact line</Label>
              <Textarea
                id={`contact-line-${idSuffix}`}
                value={contactLine}
                onChange={(e) => setContactLine(e.target.value)}
                rows={2}
                placeholder="1-800-XXX-XXXX (Press 1, 2)"
              />
            </div>
            <fieldset className="space-y-3">
              <legend className="text-label text-foreground">Reminders</legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reminder-window-days">Days before due</Label>
                  <Input
                    id="reminder-window-days"
                    type="number"
                    min={0}
                    max={60}
                    value={reminderWindowDays}
                    onChange={(e) => setReminderWindowDays(e.target.value)}
                    placeholder={`Default (${DEFAULT_WINDOW})`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reminder-interval">How often</Label>
                  <Select
                    value={String(reminderIntervalMinutes)}
                    onValueChange={(v) =>
                      setReminderIntervalMinutes(
                        Number(v) as ReminderIntervalMinutes,
                      )
                    }
                  >
                    <SelectTrigger id="reminder-interval">
                      <SelectValue placeholder="Once per day" />
                    </SelectTrigger>
                    <SelectContent>
                      {REMINDER_INTERVALS.map((i) => (
                        <SelectItem key={i.value} value={String(i.value)}>
                          {i.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </fieldset>
            <div className="space-y-1.5">
              <FieldLabelWithHint
                htmlFor="gmail-month-offset"
                label="Statement month shift"
                hint={GMAIL_MONTH_OFFSET_HINT}
              />
              <Input
                id="gmail-month-offset"
                type="number"
                value={gmailMonthOffset}
                onChange={(e) => setGmailMonthOffset(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`notes-${idSuffix}`}>Notes</Label>
              <Textarea
                id={`notes-${idSuffix}`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>
        ) : null}
      </div>

      <DialogFooter className="sticky bottom-[-1.5rem] z-10 mt-0 bg-card">
        <Button type="submit" loading={pending} className="w-full sm:w-auto">
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h3 className="text-eyebrow text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}
