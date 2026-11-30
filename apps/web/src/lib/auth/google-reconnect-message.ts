const EMAIL_IN_PARENS = /\(([^@\s)]+@[^@\s)]+)\)/;
const BARE_EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

function splitAccountScopedMessage(raw: string): {
  accountLabel?: string;
  errorText: string;
} {
  const colonIndex = raw.indexOf(": ");
  if (colonIndex <= 0 || colonIndex > 120) {
    return { errorText: raw };
  }

  const prefix = raw.slice(0, colonIndex).trim();
  if (!prefix.includes("@") && !/^google account$/i.test(prefix)) {
    return { errorText: raw };
  }

  return {
    accountLabel: prefix,
    errorText: raw.slice(colonIndex + 2).trim(),
  };
}

function extractEmailFromLabel(label: string): string | undefined {
  const inParens = label.match(EMAIL_IN_PARENS)?.[1]?.trim();
  if (inParens) return inParens.toLowerCase();
  const bare = label.match(BARE_EMAIL)?.[0]?.trim();
  return bare ? bare.toLowerCase() : undefined;
}

/** Account identity parsed from a reconnect error message. */
export function parseGoogleReconnectAccount(message: string | null): {
  label: string | null;
  email: string | null;
} {
  if (!message?.trim()) return { label: null, email: null };

  const { accountLabel, errorText } = splitAccountScopedMessage(message.trim());
  if (accountLabel) {
    return {
      label: accountLabel,
      email: extractEmailFromLabel(accountLabel) ?? null,
    };
  }

  const fromBody = extractEmailFromLabel(errorText) ?? null;
  return { label: fromBody, email: fromBody };
}

/**
 * Short reason for the reconnect modal body.
 * Account identity is shown separately in the UI — do not repeat it here.
 */
export function formatGoogleReconnectReason(message: string | null): string {
  if (!message?.trim()) {
    return "We need Google access to read statement emails from Gmail.";
  }

  const { errorText } = splitAccountScopedMessage(message.trim());
  const normalized = errorText.toLowerCase();

  if (
    /gmail is not connected|not connected|connect a google account|sign in with google to grant/.test(
      normalized,
    )
  ) {
    return "Connect Google so we can fetch statement emails from Gmail.";
  }

  if (
    /invalid_grant|refresh token expired|token has been expired or revoked|expired or revoked|google oauth failed|needs to be reconnected/.test(
      normalized,
    )
  ) {
    return "Access expired or was revoked. Reconnect so we can keep reading statement emails.";
  }

  if (/gmail\.readonly|scope|grant gmail|missing gmail/.test(normalized)) {
    return "Gmail permission is missing. Reconnect and allow Gmail access.";
  }

  if (/reconnect google|reconnect gmail|please connect/.test(normalized)) {
    return "Google access needs a refresh. Reconnect to continue.";
  }

  return "We can't reach Gmail right now. Reconnect to continue.";
}
