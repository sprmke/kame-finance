"use client";

import { useSyncExternalStore } from "react";
import { Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useReconnectGoogle } from "@/hooks/use-reconnect-google";
import { formatGoogleReconnectReason } from "@/lib/auth/google-reconnect-message";
import {
  dismissGoogleReconnectModal,
  getGoogleReconnectServerSnapshot,
  getGoogleReconnectSnapshot,
  subscribeGoogleReconnect,
} from "@/lib/auth/google-reconnect-store";

export function GoogleReconnectModal() {
  const snapshot = useSyncExternalStore(
    subscribeGoogleReconnect,
    getGoogleReconnectSnapshot,
    getGoogleReconnectServerSnapshot,
  );
  const { reconnectGoogle, isReconnectPending } = useReconnectGoogle();
  const reason = formatGoogleReconnectReason(snapshot.message);
  const accountEmail = snapshot.accountEmail;
  const accountLabel = snapshot.accountLabel;
  const isConnectedAccount = Boolean(accountEmail || accountLabel);
  const primaryLabel = accountEmail
    ? `Reconnect ${accountEmail}`
    : isConnectedAccount
      ? "Reconnect Google"
      : "Connect Google";

  return (
    <Dialog
      open={snapshot.open}
      onOpenChange={(open) => {
        if (!open) dismissGoogleReconnectModal();
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Mail className="size-5" aria-hidden />
          </div>
          <DialogTitle>
            {isConnectedAccount ? "Reconnect Google" : "Connect Google"}
          </DialogTitle>
          <DialogDescription>{reason}</DialogDescription>
        </DialogHeader>

        {accountEmail || accountLabel ? (
          <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">Google account</p>
            <p className="truncate text-sm font-medium text-foreground">
              {accountEmail ?? accountLabel}
            </p>
            {accountNameSecondary(accountLabel, accountEmail)}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            className="w-full"
            onClick={() =>
              reconnectGoogle({
                loginHint: accountEmail,
              })
            }
            disabled={isReconnectPending}
          >
            {isReconnectPending ? "Opening Google…" : primaryLabel}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="w-full"
            onClick={dismissGoogleReconnectModal}
          >
            Not now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function accountNameSecondary(
  accountLabel: string | null,
  accountEmail: string | null,
) {
  if (!accountLabel || !accountEmail) return null;
  if (accountLabel.toLowerCase() === accountEmail.toLowerCase()) return null;
  if (accountLabel.toLowerCase().includes(accountEmail.toLowerCase())) {
    const nameOnly = accountLabel.replace(/\s*\([^)]*@[^)]*\)\s*$/, "").trim();
    if (!nameOnly || nameOnly.toLowerCase() === accountEmail.toLowerCase()) {
      return null;
    }
    return (
      <p className="truncate text-xs text-muted-foreground">{nameOnly}</p>
    );
  }
  return (
    <p className="truncate text-xs text-muted-foreground">{accountLabel}</p>
  );
}
