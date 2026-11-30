"use client";

import { useState } from "react";

import { ROUTES } from "@/config/routes";
import { api } from "@/lib/api/client";
import { closeGoogleReconnectModal } from "@/lib/auth/google-reconnect-store";

type ReconnectGoogleOptions = {
  callbackUrl?: string;
  creditCardIds?: string[];
  /** Prefill Google account picker with this email. */
  loginHint?: string | null;
};

export function useReconnectGoogle() {
  const [isPending, setIsPending] = useState(false);
  const getLinkUrl = api.integrations.getGoogleLinkUrl.useMutation();

  async function reconnectGoogle(options?: ReconnectGoogleOptions) {
    setIsPending(true);
    const callbackUrl =
      options?.callbackUrl ??
      (typeof window !== "undefined"
        ? window.location.href
        : ROUTES.dashboard.settings);

    try {
      const loginHint = options?.loginHint?.trim() || undefined;
      const result = await getLinkUrl.mutateAsync({
        callbackUrl,
        creditCardIds: options?.creditCardIds,
        ...(loginHint ? { loginHint } : {}),
      });
      closeGoogleReconnectModal();
      window.location.href = result.url;
    } finally {
      setIsPending(false);
    }
  }

  return { reconnectGoogle, isReconnectPending: isPending };
}
