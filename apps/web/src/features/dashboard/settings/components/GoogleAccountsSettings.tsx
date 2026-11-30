"use client";

import { useEffect, useMemo, useState } from "react";
import { CreditCard, Mail, Plus, RefreshCw, Unlink } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SettingsCard } from "@/components/shared/SettingsCard";
import {
  CreditCardChecklistSkeleton,
  GoogleAccountsListSkeleton,
} from "@/components/shared/skeletons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ROUTES } from "@/config/routes";
import { api } from "@/lib/api/client";
import { CardChip } from "@/lib/credit-cards/CardVisual";
import { formatBankIssuer } from "@/lib/db/schema/credit-cards";
import {
  formatGoogleAccountLabel,
  formatGoogleAccountSubtitle,
  formatGoogleAccountTitle,
} from "@/lib/google/google-account-display";
import { cn } from "@/lib/utils/cn";

type GoogleAccountOption = {
  id: string;
  name: string | null;
  email: string | null;
  isDefault: boolean;
};

function defaultGoogleAccountId(
  googleAccounts: GoogleAccountOption[],
): string | null {
  return googleAccounts.find((account) => account.isDefault)?.id ?? null;
}

function effectiveCardGoogleAccountId(
  card: { googleAccountId: string | null },
  defaultAccountId: string | null,
): string | null {
  return card.googleAccountId ?? defaultAccountId;
}

function isCardLockedToOtherGoogleAccount(
  card: { googleAccountId: string | null },
  targetAccountId: string | null,
  defaultAccountId: string | null,
): boolean {
  const ownerId = effectiveCardGoogleAccountId(card, defaultAccountId);
  if (!ownerId) return false;
  if (!targetAccountId) return true;
  return ownerId !== targetAccountId;
}

type CreditCardLinkChecklistProps = {
  selectedIds: string[];
  onToggle: (cardId: string) => void;
  accountId: string | null;
  googleAccounts: GoogleAccountOption[];
  idPrefix: string;
  /** When true, cards already on another account cannot be selected. */
  lockLinkedToOtherAccounts?: boolean;
};

function CreditCardLinkChecklist({
  selectedIds,
  onToggle,
  accountId,
  googleAccounts,
  idPrefix,
  lockLinkedToOtherAccounts = false,
}: CreditCardLinkChecklistProps) {
  const { data: cards, isLoading: cardsLoading } =
    api.creditCards.list.useQuery();

  const activeCards = useMemo(
    () => (cards ?? []).filter((c) => c.isActive),
    [cards],
  );

  const defaultAccountId = useMemo(
    () => defaultGoogleAccountId(googleAccounts),
    [googleAccounts],
  );

  const accountEmailById = useMemo(() => {
    const map = new Map<string, string>();
    for (const account of googleAccounts) {
      map.set(account.id, formatGoogleAccountLabel(account));
    }
    return map;
  }, [googleAccounts]);

  if (cardsLoading) {
    return <CreditCardChecklistSkeleton />;
  }

  if (activeCards.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border-strong bg-muted/50 px-3 py-6 text-center text-sm text-muted-foreground">
        No credit cards configured.
      </p>
    );
  }

  return (
    <ul className="max-h-64 divide-y overflow-y-auto rounded-md border">
      {activeCards.map((card) => {
        const checked = selectedIds.includes(card.id);
        const inputId = `${idPrefix}-${card.id}`;
        const ownerId = effectiveCardGoogleAccountId(card, defaultAccountId);
        const locked =
          lockLinkedToOtherAccounts &&
          isCardLockedToOtherGoogleAccount(card, accountId, defaultAccountId);
        const linkedLabel =
          ownerId &&
          (!accountId || ownerId !== accountId) &&
          accountEmailById.get(ownerId);

        return (
          <li key={card.id}>
            <label
              htmlFor={inputId}
              className={cn(
                "flex min-h-11 items-center gap-3 px-3 py-2 transition-colors",
                locked
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer hover:bg-muted/60",
                checked && !locked && "bg-accent/50",
              )}
            >
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                disabled={locked}
                onChange={() => {
                  if (!locked) onToggle(card.id);
                }}
                className="size-4 shrink-0 accent-primary disabled:cursor-not-allowed"
              />
              <CardChip
                issuerId={card.issuer}
                color={card.color}
                className="h-5 w-7"
              />
              <span className="min-w-0 text-sm">
                <span className="block truncate text-foreground">
                  {card.label ?? formatBankIssuer(card.issuer)}{" "}
                  <span className="num text-muted-foreground">
                    •••• {card.last4}
                  </span>
                </span>
                {linkedLabel ? (
                  <span className="block text-xs text-muted-foreground">
                    Linked to {linkedLabel}
                  </span>
                ) : null}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function resolveLinkedCardIds(
  cards: { id: string; googleAccountId: string | null }[],
  accountId: string,
  isDefault: boolean,
): string[] {
  return cards
    .filter(
      (card) =>
        card.googleAccountId === accountId ||
        (isDefault && card.googleAccountId === null),
    )
    .map((card) => card.id);
}

type ConnectGoogleAccountDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCreditCardIds?: string[];
  reconnectAccountId?: string | null;
  googleAccounts: GoogleAccountOption[];
};

export function ConnectGoogleAccountDialog({
  open,
  onOpenChange,
  initialCreditCardIds = [],
  reconnectAccountId = null,
  googleAccounts,
}: ConnectGoogleAccountDialogProps) {
  const utils = api.useUtils();
  const { data: cards } = api.creditCards.list.useQuery(undefined, {
    enabled: open,
  });
  const getLinkUrl = api.integrations.getGoogleLinkUrl.useMutation({
    onError: (e) => toast.error(e.message),
  });

  const [selectedIds, setSelectedIds] =
    useState<string[]>(initialCreditCardIds);

  const defaultAccountId = useMemo(
    () => defaultGoogleAccountId(googleAccounts),
    [googleAccounts],
  );

  useEffect(() => {
    if (!open) return;
    const selectableIds = (cards ?? [])
      .filter((card) => card.isActive)
      .filter(
        (card) =>
          !isCardLockedToOtherGoogleAccount(
            card,
            reconnectAccountId,
            defaultAccountId,
          ),
      )
      .map((card) => card.id);
    setSelectedIds(
      initialCreditCardIds.filter((id) => selectableIds.includes(id)),
    );
  }, [open, initialCreditCardIds, cards, reconnectAccountId, defaultAccountId]);

  function toggleCard(cardId: string) {
    setSelectedIds((current) =>
      current.includes(cardId)
        ? current.filter((id) => id !== cardId)
        : [...current, cardId],
    );
  }

  async function handleConnect() {
    const reconnectAccount = reconnectAccountId
      ? googleAccounts.find((account) => account.id === reconnectAccountId)
      : null;
    const loginHint = reconnectAccount?.email?.trim() || undefined;
    const result = await getLinkUrl.mutateAsync({
      callbackUrl: ROUTES.dashboard.settings,
      creditCardIds: selectedIds,
      ...(loginHint ? { loginHint } : {}),
    });
    void utils.integrations.listGoogleAccounts.invalidate();
    window.location.href = result.url;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {reconnectAccountId ? "Reconnect Google" : "Connect Google"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Credit cards</Label>
            <CreditCardLinkChecklist
              selectedIds={selectedIds}
              onToggle={toggleCard}
              accountId={reconnectAccountId}
              googleAccounts={googleAccounts}
              idPrefix="google-link-card"
              lockLinkedToOtherAccounts
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={() => void handleConnect()}
            loading={getLinkUrl.isPending}
          >
            {getLinkUrl.isPending ? "Redirecting…" : "Continue with Google"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type ManageGoogleAccountCardsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: GoogleAccountOption | null;
  googleAccounts: GoogleAccountOption[];
};

function ManageGoogleAccountCardsDialog({
  open,
  onOpenChange,
  account,
  googleAccounts,
}: ManageGoogleAccountCardsDialogProps) {
  const utils = api.useUtils();
  const { data: cards } = api.creditCards.list.useQuery(undefined, {
    enabled: open && !!account,
  });

  const updateCards = api.integrations.updateGoogleAccountCards.useMutation({
    onSuccess: () => {
      toast.success("Credit cards updated");
      void utils.integrations.listGoogleAccounts.invalidate();
      void utils.creditCards.list.invalidate();
      onOpenChange(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const defaultAccountId = useMemo(
    () => defaultGoogleAccountId(googleAccounts),
    [googleAccounts],
  );

  useEffect(() => {
    if (!open || !account || !cards) return;
    setSelectedIds(resolveLinkedCardIds(cards, account.id, account.isDefault));
  }, [open, account, cards]);

  function toggleCard(cardId: string) {
    setSelectedIds((current) =>
      current.includes(cardId)
        ? current.filter((id) => id !== cardId)
        : [...current, cardId],
    );
  }

  function handleSave() {
    if (!account || !cards) return;
    const selectableIds = cards
      .filter((card) => card.isActive)
      .filter(
        (card) =>
          !isCardLockedToOtherGoogleAccount(card, account.id, defaultAccountId),
      )
      .map((card) => card.id);
    updateCards.mutate({
      accountId: account.id,
      creditCardIds: selectedIds.filter((id) => selectableIds.includes(id)),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Credit cards for{" "}
            {account ? formatGoogleAccountTitle(account) : "Google account"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <CreditCardLinkChecklist
            selectedIds={selectedIds}
            onToggle={toggleCard}
            accountId={account?.id ?? null}
            googleAccounts={googleAccounts}
            idPrefix="google-manage-card"
            lockLinkedToOtherAccounts
          />
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!account}
            loading={updateCards.isPending}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function GoogleAccountsSettings() {
  const utils = api.useUtils();
  const { data: googleAccounts, isLoading } =
    api.integrations.listGoogleAccounts.useQuery();
  const disconnect = api.integrations.disconnectGoogleAccount.useMutation({
    onSuccess: () => {
      toast.success("Google account disconnected");
      void utils.integrations.listGoogleAccounts.invalidate();
      void utils.integrations.list.invalidate();
      void utils.creditCards.list.invalidate();
      setDisconnectId(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const [connectOpen, setConnectOpen] = useState(false);
  const [manageAccount, setManageAccount] =
    useState<GoogleAccountOption | null>(null);
  const [reconnectAccountId, setReconnectAccountId] = useState<string | null>(
    null,
  );
  const [disconnectId, setDisconnectId] = useState<string | null>(null);
  const [initialCardIds, setInitialCardIds] = useState<string[]>([]);

  const { data: cards } = api.creditCards.list.useQuery();

  const accountOptions: GoogleAccountOption[] = useMemo(
    () =>
      (googleAccounts ?? []).map((account) => ({
        id: account.id,
        name: account.name,
        email: account.email,
        isDefault: account.isDefault,
      })),
    [googleAccounts],
  );

  function openConnect(options?: {
    accountId?: string | null;
    creditCardIds?: string[];
  }) {
    setReconnectAccountId(options?.accountId ?? null);
    setInitialCardIds(options?.creditCardIds ?? []);
    setConnectOpen(true);
  }

  function linkedCardIdsForAccount(accountId: string, isDefault: boolean) {
    if (!cards) return [];
    return resolveLinkedCardIds(cards, accountId, isDefault);
  }

  const hasAccounts = (googleAccounts?.length ?? 0) > 0;

  return (
    <>
      <SettingsCard
        icon={Mail}
        title="Gmail & Google Calendar"
        bodyClassName={hasAccounts && !isLoading ? "p-0" : undefined}
        footer={
          hasAccounts ? (
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => openConnect()}
            >
              <Plus />
              Add Google account
            </Button>
          ) : null
        }
      >
        {isLoading ? (
          <GoogleAccountsListSkeleton />
        ) : hasAccounts ? (
          <ul className="divide-y">
            {googleAccounts!.map((account) => {
              const title = formatGoogleAccountTitle(account);
              const subtitle = formatGoogleAccountSubtitle(account);
              return (
                <li
                  key={account.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3.5 sm:px-5"
                >
                  <span
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-medium uppercase text-accent-foreground"
                    aria-hidden
                  >
                    {title.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {title}
                      </span>
                      {account.isDefault ? (
                        <StatusBadge label="Default" variant="muted" />
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {subtitle ? `${subtitle} · ` : ""}
                      <span className="num">{account.linkedCardCount}</span>{" "}
                      card{account.linkedCardCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    {account.hasRefreshToken ? (
                      <StatusBadge label="Connected" variant="success" />
                    ) : (
                      <StatusBadge label="Reconnect" variant="warning" />
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-auto sm:ml-2"
                      onClick={() =>
                        setManageAccount({
                          id: account.id,
                          name: account.name,
                          email: account.email,
                          isDefault: account.isDefault,
                        })
                      }
                    >
                      <CreditCard />
                      Cards
                    </Button>
                    <Button
                      type="button"
                      variant={account.hasRefreshToken ? "ghost" : "default"}
                      size="sm"
                      onClick={() =>
                        openConnect({
                          accountId: account.id,
                          creditCardIds: linkedCardIdsForAccount(
                            account.id,
                            account.isDefault,
                          ),
                        })
                      }
                    >
                      <RefreshCw />
                      Reconnect
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Disconnect ${title}`}
                      onClick={() => setDisconnectId(account.id)}
                    >
                      <Unlink />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">No Google accounts</p>
            <Button
              type="button"
              className="w-full sm:w-auto"
              onClick={() => openConnect()}
            >
              Connect Google
            </Button>
          </div>
        )}
      </SettingsCard>

      <ConnectGoogleAccountDialog
        open={connectOpen}
        onOpenChange={setConnectOpen}
        initialCreditCardIds={initialCardIds}
        reconnectAccountId={reconnectAccountId}
        googleAccounts={accountOptions}
      />

      <ManageGoogleAccountCardsDialog
        open={!!manageAccount}
        onOpenChange={(open) => !open && setManageAccount(null)}
        account={manageAccount}
        googleAccounts={accountOptions}
      />

      <ConfirmDialog
        open={!!disconnectId}
        onOpenChange={(open) => !open && setDisconnectId(null)}
        title="Disconnect Google account?"
        description="Linked credit cards will no longer use this Gmail inbox for SOA fetch."
        confirmLabel="Disconnect"
        variant="destructive"
        onConfirm={() => {
          if (disconnectId) disconnect.mutate({ accountId: disconnectId });
        }}
      />
    </>
  );
}
