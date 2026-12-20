export type AiFailureKind =
  | "quota"
  | "rate_limit"
  | "server"
  | "timeout"
  | "network"
  | "auth"
  | "bad_request"
  | "truncated"
  | "invalid_output";

export class AiProviderError extends Error {
  constructor(
    readonly kind: AiFailureKind,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

/** Unreadable output after repair stops the chain; every other failure moves on. A 400, 404, 413, refusal or cut-off answer skips to the next provider, not the next key. */
export function shouldFailOver(kind: AiFailureKind): boolean {
  return kind !== "invalid_output";
}

const INVALID_KEY_PATTERNS = [
  /API_KEY_INVALID/,
  /API key not valid/i,
  /API key expired/i,
];

const QUOTA_PATTERNS = [
  /credit balance is too low/i,
  /insufficient_quota/i,
  /billing_hard_limit/i,
];

function errorMessage(body: string, status: number): string {
  try {
    const parsed = JSON.parse(body) as {
      error?: { message?: string } | string;
    };
    const err = parsed.error;
    const message = typeof err === "string" ? err : err?.message;
    if (message) return message.slice(0, 240);
  } catch {}
  return body.trim().slice(0, 240) || `HTTP ${status}`;
}

export function classifyHttpFailure(
  status: number,
  body: string,
): AiProviderError {
  const message = errorMessage(body, status);
  const quota = QUOTA_PATTERNS.some((p) => p.test(body));
  if (quota || status === 402)
    return new AiProviderError("quota", message, status);
  if (status === 429) return new AiProviderError("rate_limit", message, status);
  if (
    status === 401 ||
    status === 403 ||
    INVALID_KEY_PATTERNS.some((p) => p.test(body))
  ) {
    return new AiProviderError("auth", message, status);
  }
  if (status === 408) return new AiProviderError("timeout", message, status);
  if (status >= 500) {
    return new AiProviderError("server", message, status);
  }
  return new AiProviderError("bad_request", message, status);
}

export function toAiProviderError(err: unknown): AiProviderError {
  if (err instanceof AiProviderError) return err;
  const name = err instanceof Error ? err.name : "";
  const message = err instanceof Error ? err.message : String(err);
  if (name === "TimeoutError" || name === "AbortError") {
    return new AiProviderError("timeout", message);
  }
  return new AiProviderError("network", message);
}
