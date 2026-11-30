import { isGoogleReconnectRequiredError } from "@/lib/auth/google-reconnect";
import { parseGoogleReconnectAccount } from "@/lib/auth/google-reconnect-message";

export type GoogleReconnectAccount = {
  accountId: string | null;
  accountEmail: string | null;
  accountName: string | null;
  accountLabel: string | null;
};

type GoogleReconnectSnapshot = {
  open: boolean;
  message: string | null;
} & GoogleReconnectAccount;

type OpenGoogleReconnectOptions = {
  force?: boolean;
  accountId?: string | null;
  accountEmail?: string | null;
  accountName?: string | null;
};

type Listener = () => void;

const CLOSED_SNAPSHOT: GoogleReconnectSnapshot = {
  open: false,
  message: null,
  accountId: null,
  accountEmail: null,
  accountName: null,
  accountLabel: null,
};

let snapshot: GoogleReconnectSnapshot = CLOSED_SNAPSHOT;
let dismissed = false;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener();
}

function resolveAccountFields(
  message: string | null,
  options?: OpenGoogleReconnectOptions,
): GoogleReconnectAccount {
  const parsed = parseGoogleReconnectAccount(message);
  const accountEmail =
    options?.accountEmail?.trim().toLowerCase() || parsed.email || null;
  const accountName = options?.accountName?.trim() || null;
  const accountLabel =
    parsed.label ||
    (accountName && accountEmail
      ? `${accountName} (${accountEmail})`
      : accountEmail || accountName || null);

  return {
    accountId: options?.accountId?.trim() || null,
    accountEmail,
    accountName,
    accountLabel,
  };
}

export function subscribeGoogleReconnect(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getGoogleReconnectSnapshot(): GoogleReconnectSnapshot {
  return snapshot;
}

/** Stable snapshot for useSyncExternalStore SSR — must not allocate per call. */
export function getGoogleReconnectServerSnapshot(): GoogleReconnectSnapshot {
  return CLOSED_SNAPSHOT;
}

export function openGoogleReconnectModal(
  message?: string | null,
  options?: OpenGoogleReconnectOptions,
): void {
  if (dismissed && !options?.force) return;
  if (options?.force) dismissed = false;
  const trimmed = message?.trim() || null;
  snapshot = {
    open: true,
    message: trimmed,
    ...resolveAccountFields(trimmed, options),
  };
  emit();
}

export function closeGoogleReconnectModal(): void {
  if (!snapshot.open && !snapshot.message) return;
  snapshot = CLOSED_SNAPSHOT;
  emit();
}

/** Hide the prompt until the next failed action or a healthy auth check. */
export function dismissGoogleReconnectModal(): void {
  dismissed = true;
  closeGoogleReconnectModal();
}

/** Clear a dismissal once Gmail is healthy again. */
export function acknowledgeGoogleReconnect(): void {
  dismissed = false;
  closeGoogleReconnectModal();
}

export function notifyGoogleReconnectRequired(
  error: unknown,
  options?: Omit<OpenGoogleReconnectOptions, "force">,
): void {
  if (!isGoogleReconnectRequiredError(error)) return;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof (error as { message: unknown }).message === "string"
        ? (error as { message: string }).message
        : null;
  openGoogleReconnectModal(message, { ...options, force: true });
}
