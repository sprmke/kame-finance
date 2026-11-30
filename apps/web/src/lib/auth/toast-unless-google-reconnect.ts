import { toast } from "sonner";

import {
  isGoogleReconnectRequiredError,
  isGoogleReconnectRequiredMessage,
} from "@/lib/auth/google-reconnect";
import {
  notifyGoogleReconnectRequired,
  openGoogleReconnectModal,
} from "@/lib/auth/google-reconnect-store";

/** Show an error toast unless a Google reconnect modal should handle it instead. */
export function toastErrorUnlessGoogleReconnect(
  error: unknown,
  fallback = "Something went wrong",
): void {
  if (isGoogleReconnectRequiredError(error)) {
    notifyGoogleReconnectRequired(error);
    return;
  }

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof (error as { message: unknown }).message === "string"
        ? (error as { message: string }).message
        : fallback;

  toast.error(message || fallback);
}

/** For soft failures (`result.ok: false`) that still need reconnect UX. */
export function toastOrOpenGoogleReconnect(
  message: string | null | undefined,
  options?: { duration?: number; fallback?: string },
): void {
  const text = message?.trim() || options?.fallback || "Something went wrong";
  if (isGoogleReconnectRequiredMessage(text)) {
    openGoogleReconnectModal(text, { force: true });
    return;
  }
  toast.error(text, {
    duration: options?.duration,
  });
}
