import { createHash } from "node:crypto";

import {
  AiProviderError,
  shouldFailOver,
  toAiProviderError,
  type AiFailureKind,
} from "./errors";
import type { TransportUsage } from "./transports";
import type { AiKeyProvider } from "./types";

export type PricePerMTok = { input: number; output: number };

export type ChainStepConfig = {
  provider: AiKeyProvider;
  model: string;
  price: PricePerMTok;
  timeoutMs: number;
  /** Left out for providers that should use their own default. */
  maxOutputTokens?: number;
};

export type ChainStep = ChainStepConfig & { keys: string[] };

export type ChainState = {
  /** Next key index per scope and provider, so keys take turns. */
  rotation: Map<string, number>;
  /** Key fingerprint to the time its credit or quota error clears. */
  breaker: Map<string, number>;
};

export function createChainState(): ChainState {
  return { rotation: new Map(), breaker: new Map() };
}

const sharedChainState = createChainState();

/** A key that hit a quota or credit error is skipped for this long (per server instance). */
export const QUOTA_BREAKER_MS = 10 * 60_000;

/** A revoked or invalid key is skipped for this long, shorter than quota because a provider-side fix such as permissions can clear it soon. */
export const AUTH_BREAKER_MS = 2 * 60_000;

/** Below this much remaining time a new attempt cannot finish, so the chain stops. */
export const MIN_ATTEMPT_MS = 3_000;

export function buildChain(
  configs: ChainStepConfig[],
  keysByProvider: Record<AiKeyProvider, string[]>,
): ChainStep[] {
  return configs
    .map((config) => ({ ...config, keys: keysByProvider[config.provider] }))
    .filter((step) => step.keys.length > 0);
}

export function estimateCostUsd(
  price: PricePerMTok,
  usage: TransportUsage,
): number {
  return (
    (usage.inputTokens * price.input + usage.outputTokens * price.output) /
    1_000_000
  );
}

function keyFingerprint(provider: AiKeyProvider, key: string): string {
  return `${provider}:${createHash("sha256").update(key).digest("hex").slice(0, 12)}`;
}

export type ChainAttempt = {
  provider: AiKeyProvider;
  kind: AiFailureKind | "breaker_open";
  status?: number;
};

export type ChainOutcome<T> =
  | {
      ok: true;
      value: T;
      provider: AiKeyProvider;
      model: string;
      usage: TransportUsage;
      costUsd: number;
      attempts: ChainAttempt[];
    }
  | {
      ok: false;
      reason: "no_steps" | "stopped" | "exhausted" | "deadline";
      attempts: ChainAttempt[];
    };

export type RunChainOptions<T> = {
  steps: ChainStep[];
  /** Calls one provider with one key and returns the parsed value. Throws AiProviderError. */
  call: (
    step: ChainStep,
    apiKey: string,
    timeoutMs: number,
  ) => Promise<{ value: T; usage: TransportUsage }>;
  /** Total time for the whole chain, so failover never stacks timeouts. */
  deadlineMs: number;
  scope: string;
  logTag: string;
  state?: ChainState;
  now?: () => number;
};

export async function runChain<T>(
  opts: RunChainOptions<T>,
): Promise<ChainOutcome<T>> {
  const state = opts.state ?? sharedChainState;
  const now = opts.now ?? Date.now;
  const deadlineAt = now() + opts.deadlineMs;
  const attempts: ChainAttempt[] = [];

  if (opts.steps.length === 0)
    return { ok: false, reason: "no_steps", attempts };

  for (const step of opts.steps) {
    const rotationKey = `${opts.scope}|${step.provider}`;
    const start = (state.rotation.get(rotationKey) ?? 0) % step.keys.length;

    for (let i = 0; i < step.keys.length; i++) {
      const index = (start + i) % step.keys.length;
      const apiKey = step.keys[index]!;
      const fingerprint = keyFingerprint(step.provider, apiKey);

      const clearsAt = state.breaker.get(fingerprint);
      if (clearsAt !== undefined) {
        if (clearsAt > now()) {
          attempts.push({ provider: step.provider, kind: "breaker_open" });
          continue;
        }
        state.breaker.delete(fingerprint);
      }

      const remaining = deadlineAt - now();
      if (remaining < MIN_ATTEMPT_MS) {
        console.warn(`[${opts.logTag}] AI deadline reached, giving up`);
        return { ok: false, reason: "deadline", attempts };
      }

      try {
        const { value, usage } = await opts.call(
          step,
          apiKey,
          Math.min(step.timeoutMs, remaining),
        );
        state.rotation.set(rotationKey, (index + 1) % step.keys.length);
        return {
          ok: true,
          value,
          provider: step.provider,
          model: step.model,
          usage,
          costUsd: estimateCostUsd(step.price, usage),
          attempts,
        };
      } catch (err) {
        const failure: AiProviderError = toAiProviderError(err);
        attempts.push({
          provider: step.provider,
          kind: failure.kind,
          status: failure.status,
        });
        console.warn(
          `[${opts.logTag}] ${step.provider} ${failure.kind}${failure.status ? ` (${failure.status})` : ""}: ${failure.message}`,
        );
        if (failure.kind === "quota" || failure.kind === "auth") {
          const windowMs =
            failure.kind === "quota" ? QUOTA_BREAKER_MS : AUTH_BREAKER_MS;
          state.breaker.set(fingerprint, now() + windowMs);
        }
        if (!shouldFailOver(failure.kind)) {
          return { ok: false, reason: "stopped", attempts };
        }
        if (failure.kind === "bad_request" || failure.kind === "truncated")
          break;
      }
    }
  }

  return { ok: false, reason: "exhausted", attempts };
}
