import { describe, expect, it } from "vitest";

import {
  AUTH_BREAKER_MS,
  QUOTA_BREAKER_MS,
  buildChain,
  createChainState,
  estimateCostUsd,
  runChain,
  type ChainStep,
  type ChainStepConfig,
} from "./chain";
import { AiProviderError, type AiFailureKind } from "./errors";
import { mergeProviderKeys, readPlatformKeys } from "./platform-keys";
import { RECEIPT_CHAIN } from "./receipt-chain";
import { TRANSPORTS } from "./transports";
import type { AiKeyProvider } from "./types";

const NO_KEYS: Record<AiKeyProvider, string[]> = {
  anthropic: [],
  openai: [],
  gemini: [],
  groq: [],
};

const USAGE = { inputTokens: 1_000_000, outputTokens: 1_000_000 };

function steps(keys: Partial<Record<AiKeyProvider, string[]>>): ChainStep[] {
  return buildChain(RECEIPT_CHAIN, { ...NO_KEYS, ...keys });
}

/** Scripted provider answers keyed by "provider:key". A string is a failure kind. */
function scripted(script: Record<string, AiFailureKind | "ok">) {
  const seen: string[] = [];
  const call = async (step: ChainStep, apiKey: string, timeoutMs: number) => {
    const id = `${step.provider}:${apiKey}`;
    seen.push(`${id}@${timeoutMs}`);
    const outcome = script[id] ?? "ok";
    if (outcome !== "ok") {
      throw new AiProviderError(outcome, `${outcome} from ${id}`, 500);
    }
    return { value: id, usage: USAGE };
  };
  return { seen, call };
}

function run(
  stepList: ChainStep[],
  call: ReturnType<typeof scripted>["call"],
  extra: { now?: () => number; deadlineMs?: number } = {},
  state = createChainState(),
) {
  return runChain({
    steps: stepList,
    call,
    scope: "user-1",
    logTag: "test",
    deadlineMs: extra.deadlineMs ?? 55_000,
    state,
    now: extra.now,
  });
}

describe("chain order and keys", () => {
  it("answers from Claude first when every provider has a key", async () => {
    const { call } = scripted({});
    const outcome = await run(
      steps({ anthropic: ["a"], openai: ["o"], gemini: ["g"], groq: ["q"] }),
      call,
    );
    expect(outcome).toMatchObject({ ok: true, provider: "anthropic" });
  });

  it.each([
    [0, []],
    [1, ["gemini"]],
    [2, ["anthropic", "gemini"]],
    [3, ["anthropic", "openai", "gemini"]],
  ] as const)("keeps only providers with a key (%i providers)", (_n, names) => {
    const keys = Object.fromEntries(names.map((n) => [n, [`${n}-key`]]));
    expect(steps(keys).map((s) => s.provider)).toEqual([...names]);
  });

  it("with only Gemini keys, answers from Gemini and rotates keys per user", async () => {
    const { seen, call } = scripted({});
    const state = createChainState();
    const chain = steps({ gemini: ["g1", "g2"] });
    await run(chain, call, {}, state);
    await run(chain, call, {}, state);
    expect(seen.map((s) => s.split("@")[0])).toEqual([
      "gemini:g1",
      "gemini:g2",
    ]);
  });

  it("user keys win over platform keys per provider", () => {
    const merged = mergeProviderKeys(
      { ...NO_KEYS, gemini: ["user-g"] },
      { ...NO_KEYS, gemini: ["plat-g"], anthropic: ["plat-a"] },
    );
    expect(merged.gemini).toEqual(["user-g"]);
    expect(merged.anthropic).toEqual(["plat-a"]);
  });

  it("ignores platform keys until AI_PLATFORM_KEYS is on", () => {
    const keys = readPlatformKeys({ ANTHROPIC_API_KEY: "sk-ant-one" });
    expect(Object.values(keys).flat()).toEqual([]);
  });

  it("reads platform keys from env and drops providers without one", () => {
    const keys = readPlatformKeys({
      AI_PLATFORM_KEYS: "on",
      ANTHROPIC_API_KEY: "sk-ant-one",
      GEMINI_API_KEY: "g1",
      GEMINI_API_KEYS: "g1, g2",
      OPENAI_API_KEY: "  ",
    });
    expect(keys.anthropic).toEqual(["sk-ant-one"]);
    expect(keys.gemini).toEqual(["g1", "g2"]);
    expect(keys.openai).toEqual([]);
    expect(keys.groq).toEqual([]);
  });
});

describe("failover rules", () => {
  it.each([
    "quota",
    "rate_limit",
    "server",
    "timeout",
    "network",
    "auth",
    "truncated",
  ] as const)("moves to the next provider on %s", async (kind) => {
    const { call } = scripted({ "anthropic:a": kind });
    const outcome = await run(steps({ anthropic: ["a"], openai: ["o"] }), call);
    expect(outcome).toMatchObject({ ok: true, provider: "openai" });
  });

  it("stops the chain on unreadable output", async () => {
    const { seen, call } = scripted({ "anthropic:a": "invalid_output" });
    const outcome = await run(steps({ anthropic: ["a"], openai: ["o"] }), call);
    expect(outcome).toMatchObject({ ok: false, reason: "stopped" });
    expect(seen).toHaveLength(1);
  });

  it("moves to the next provider on a cut-off answer, never to the next key of the same one", async () => {
    const { seen, call } = scripted({ "anthropic:a1": "truncated" });
    const outcome = await run(
      steps({ anthropic: ["a1", "a2"], openai: ["o"] }),
      call,
    );
    expect(outcome).toMatchObject({ ok: true, provider: "openai" });
    expect(seen.map((s) => s.split("@")[0])).toEqual([
      "anthropic:a1",
      "openai:o",
    ]);
  });

  it("moves to the next provider on a 400, never to the next key of the same one", async () => {
    const { seen, call } = scripted({ "anthropic:a1": "bad_request" });
    const outcome = await run(
      steps({ anthropic: ["a1", "a2"], openai: ["o"] }),
      call,
    );
    expect(outcome).toMatchObject({ ok: true, provider: "openai" });
    expect(seen.map((s) => s.split("@")[0])).toEqual([
      "anthropic:a1",
      "openai:o",
    ]);
  });

  it("tries the next key of the same provider before the next provider", async () => {
    const { seen, call } = scripted({ "gemini:g1": "rate_limit" });
    const outcome = await run(
      steps({ gemini: ["g1", "g2"], groq: ["q"] }),
      call,
    );
    expect(outcome).toMatchObject({ ok: true, provider: "gemini" });
    expect(seen.map((s) => s.split("@")[0])).toEqual([
      "gemini:g1",
      "gemini:g2",
    ]);
  });

  it("reports exhausted when every provider fails over", async () => {
    const { call } = scripted({
      "anthropic:a": "quota",
      "gemini:g": "server",
    });
    const outcome = await run(steps({ anthropic: ["a"], gemini: ["g"] }), call);
    expect(outcome).toMatchObject({ ok: false, reason: "exhausted" });
    expect(outcome.attempts.map((a) => a.kind)).toEqual(["quota", "server"]);
  });

  it("reports no_steps when there are no keys", async () => {
    const { call } = scripted({});
    expect(await run([], call)).toMatchObject({
      ok: false,
      reason: "no_steps",
    });
  });

  it("treats a thrown abort as a timeout and fails over", async () => {
    let first = true;
    const outcome = await run(
      steps({ anthropic: ["a"], openai: ["o"] }),
      async (step) => {
        if (first) {
          first = false;
          throw new DOMException("aborted", "TimeoutError");
        }
        return { value: step.provider, usage: USAGE };
      },
    );
    expect(outcome).toMatchObject({ ok: true, provider: "openai" });
    expect(outcome.attempts[0]?.kind).toBe("timeout");
  });
});

describe("provider refusals", () => {
  it("moves to the next provider when Claude refuses, never to its next key", async () => {
    const seen: string[] = [];
    const fetchImpl = (async (url: string | URL | Request) => {
      seen.push(String(url));
      const refusal = String(url).includes("anthropic.com");
      return new Response(
        JSON.stringify(
          refusal
            ? { content: [], stop_reason: "refusal", usage: {} }
            : {
                choices: [
                  { message: { content: "{}" }, finish_reason: "stop" },
                ],
                usage: { prompt_tokens: 1, completion_tokens: 1 },
              },
        ),
        { status: 200 },
      );
    }) as typeof fetch;

    const outcome = await run(
      steps({ anthropic: ["a1", "a2"], openai: ["o"] }),
      async (step, apiKey, timeoutMs) => {
        const result = await TRANSPORTS[step.provider]({
          apiKey,
          model: step.model,
          prompt: "p",
          images: [],
          timeoutMs,
          jsonSchema: { name: "x", schema: {} },
          fetchImpl,
        });
        return { value: step.provider, usage: result.usage };
      },
    );

    expect(outcome).toMatchObject({ ok: true, provider: "openai" });
    expect(seen.filter((u) => u.includes("anthropic.com"))).toHaveLength(1);
  });
});

describe("quota breaker", () => {
  it("skips a key after a quota error until the window passes", async () => {
    let clock = 0;
    const now = () => clock;
    const state = createChainState();
    const chain = steps({ anthropic: ["a"], openai: ["o"] });

    const first = scripted({ "anthropic:a": "quota" });
    await run(chain, first.call, { now }, state);
    expect(first.seen).toHaveLength(2);

    clock = QUOTA_BREAKER_MS - 1;
    const second = scripted({});
    const skipped = await run(chain, second.call, { now }, state);
    expect(skipped).toMatchObject({ ok: true, provider: "openai" });
    expect(second.seen.map((s) => s.split("@")[0])).toEqual(["openai:o"]);
    expect(skipped.attempts[0]?.kind).toBe("breaker_open");

    clock = QUOTA_BREAKER_MS + 1;
    const third = scripted({});
    const recovered = await run(chain, third.call, { now }, state);
    expect(recovered).toMatchObject({ ok: true, provider: "anthropic" });
  });

  it("skips a revoked or invalid key for a shorter window than quota", async () => {
    expect(AUTH_BREAKER_MS).toBeLessThan(QUOTA_BREAKER_MS);

    let clock = 0;
    const now = () => clock;
    const state = createChainState();
    const chain = steps({ anthropic: ["a"], openai: ["o"] });

    const first = scripted({ "anthropic:a": "auth" });
    await run(chain, first.call, { now }, state);
    expect(first.seen).toHaveLength(2);

    clock = AUTH_BREAKER_MS - 1;
    const second = scripted({});
    const skipped = await run(chain, second.call, { now }, state);
    expect(skipped).toMatchObject({ ok: true, provider: "openai" });
    expect(second.seen.map((s) => s.split("@")[0])).toEqual(["openai:o"]);
    expect(skipped.attempts[0]?.kind).toBe("breaker_open");

    clock = AUTH_BREAKER_MS + 1;
    const third = scripted({});
    const recovered = await run(chain, third.call, { now }, state);
    expect(recovered).toMatchObject({ ok: true, provider: "anthropic" });
  });

  it("keeps the longer quota window when an auth failure lands after it", async () => {
    let clock = 0;
    const now = () => clock;
    const state = createChainState();
    const chain = steps({ anthropic: ["a"], openai: ["o"] });
    const quota = scripted({ "anthropic:a": "quota" });

    const overlapping = async (
      step: ChainStep,
      apiKey: string,
      timeoutMs: number,
    ) => {
      if (step.provider === "anthropic") {
        await run(chain, quota.call, { now }, state);
        throw new AiProviderError("auth", "auth from anthropic:a", 401);
      }
      return { value: `${step.provider}:${apiKey}`, usage: USAGE };
    };
    await run(chain, overlapping, { now }, state);

    clock = AUTH_BREAKER_MS + 1;
    const next = scripted({});
    await run(chain, next.call, { now }, state);
    expect(next.seen.map((s) => s.split("@")[0])).toEqual(["openai:o"]);
  });

  it("does not trip on a plain rate limit", async () => {
    const state = createChainState();
    const chain = steps({ anthropic: ["a"], openai: ["o"] });
    await run(chain, scripted({ "anthropic:a": "rate_limit" }).call, {}, state);
    const next = scripted({});
    const outcome = await run(chain, next.call, {}, state);
    expect(outcome).toMatchObject({ ok: true, provider: "anthropic" });
  });
});

describe("deadline", () => {
  it("caps each attempt at the time left and stops once none is left", async () => {
    let clock = 0;
    const seen: number[] = [];
    const outcome = await run(
      steps({ anthropic: ["a"], openai: ["o"], gemini: ["g"] }),
      async (_step, _key, timeoutMs) => {
        seen.push(timeoutMs);
        clock += timeoutMs;
        throw new AiProviderError("timeout", "slow");
      },
      { now: () => clock, deadlineMs: 60_000 },
    );
    expect(seen).toEqual([45_000, 15_000]);
    expect(outcome).toMatchObject({ ok: false, reason: "deadline" });
  });
});

describe("cost", () => {
  it("prices usage with the provider that answered", async () => {
    const { call } = scripted({ "anthropic:a": "quota" });
    const outcome = await run(steps({ anthropic: ["a"], openai: ["o"] }), call);
    expect(outcome).toMatchObject({
      ok: true,
      provider: "openai",
      costUsd: 35,
    });
  });

  it("computes dollars from per-million prices", () => {
    const price: ChainStepConfig["price"] = { input: 2, output: 10 };
    expect(
      estimateCostUsd(price, { inputTokens: 500_000, outputTokens: 100_000 }),
    ).toBeCloseTo(2, 10);
  });
});
