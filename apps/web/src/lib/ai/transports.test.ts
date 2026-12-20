import { describe, expect, it } from "vitest";

import anthropicCreditLow from "./__fixtures__/anthropic-credit-low.json";
import anthropicOk from "./__fixtures__/anthropic-messages-ok.json";
import anthropicOverloaded from "./__fixtures__/anthropic-overloaded.json";
import geminiKeyInvalid from "./__fixtures__/gemini-key-invalid.json";
import geminiOk from "./__fixtures__/gemini-generate-ok.json";
import geminiQuota from "./__fixtures__/gemini-quota.json";
import groqOk from "./__fixtures__/groq-chat-ok.json";
import openaiOk from "./__fixtures__/openai-chat-ok.json";
import openaiQuota from "./__fixtures__/openai-insufficient-quota.json";
import { AiProviderError } from "./errors";
import { RECEIPT_JSON_SCHEMA } from "./receipt-chain";
import {
  TRANSPORTS,
  providerAcceptsImage,
  type TransportRequest,
} from "./transports";

type Recorded = { url: string; init: RequestInit };

function fakeFetch(status: number, body: unknown) {
  const calls: Recorded[] = [];
  const fetchImpl = (async (
    url: string | URL | Request,
    init?: RequestInit,
  ) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

function request(
  fetchImpl: typeof fetch,
  overrides: Partial<TransportRequest> = {},
): TransportRequest {
  return {
    apiKey: "test-key-0000000000",
    model: "test-model",
    prompt: "Check this receipt",
    images: [{ base64: "QUJD", mimeType: "image/png" }],
    timeoutMs: 5_000,
    maxOutputTokens: 512,
    jsonSchema: RECEIPT_JSON_SCHEMA,
    fetchImpl,
    ...overrides,
  };
}

function sentBody(call: Recorded) {
  return JSON.parse(String(call.init.body)) as Record<string, unknown>;
}

async function failureOf(promise: Promise<unknown>): Promise<AiProviderError> {
  try {
    await promise;
  } catch (err) {
    return err as AiProviderError;
  }
  throw new Error("expected the transport to fail");
}

describe("anthropic transport", () => {
  it("sends images before the prompt, with auth headers and a JSON schema", async () => {
    const { calls, fetchImpl } = fakeFetch(200, anthropicOk);
    const result = await TRANSPORTS.anthropic(request(fetchImpl));

    expect(calls[0]!.url).toBe("https://api.anthropic.com/v1/messages");
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["x-api-key"]).toBe("test-key-0000000000");
    expect(headers["anthropic-version"]).toBe("2023-06-01");

    const body = sentBody(calls[0]!);
    expect(body.model).toBe("test-model");
    expect(body.max_tokens).toBe(512);
    expect(body).not.toHaveProperty("temperature");
    expect(body).not.toHaveProperty("tool_choice");
    expect(body.output_config).toMatchObject({
      format: { type: "json_schema" },
    });
    const content = (body.messages as Array<{ content: unknown[] }>)[0]!
      .content;
    expect(content[0]).toEqual({
      type: "image",
      source: { type: "base64", media_type: "image/png", data: "QUJD" },
    });
    expect(content[1]).toEqual({ type: "text", text: "Check this receipt" });

    expect(JSON.parse(result.text)).toMatchObject({
      verdict: "valid",
      card_last4: "1234",
    });
    expect(result.usage).toEqual({ inputTokens: 1840, outputTokens: 112 });
  });

  it("sends a PDF as a document block", async () => {
    const { calls, fetchImpl } = fakeFetch(200, anthropicOk);
    await TRANSPORTS.anthropic(
      request(fetchImpl, {
        images: [{ base64: "UERG", mimeType: "application/pdf" }],
      }),
    );
    const content = (
      sentBody(calls[0]!).messages as Array<{ content: unknown[] }>
    )[0]!.content;
    expect(content[0]).toMatchObject({
      type: "document",
      source: { media_type: "application/pdf" },
    });
  });

  it("omits the format when no schema is given", async () => {
    const { calls, fetchImpl } = fakeFetch(200, anthropicOk);
    await TRANSPORTS.anthropic(request(fetchImpl, { jsonSchema: undefined }));
    expect(sentBody(calls[0]!).output_config).toEqual({ effort: "low" });
  });

  it("reads exhausted credits as quota", async () => {
    const { fetchImpl } = fakeFetch(400, anthropicCreditLow);
    const failure = await failureOf(TRANSPORTS.anthropic(request(fetchImpl)));
    expect(failure.kind).toBe("quota");
    expect(failure.status).toBe(400);
  });

  it("reads 529 overloaded as a server error", async () => {
    const { fetchImpl } = fakeFetch(529, anthropicOverloaded);
    const failure = await failureOf(TRANSPORTS.anthropic(request(fetchImpl)));
    expect(failure.kind).toBe("server");
  });

  it("treats a refusal as that provider's policy, so the next provider is tried", async () => {
    const { fetchImpl } = fakeFetch(200, {
      ...anthropicOk,
      stop_reason: "refusal",
    });
    const failure = await failureOf(TRANSPORTS.anthropic(request(fetchImpl)));
    expect(failure.kind).toBe("bad_request");
  });
});

describe("openai transport", () => {
  it("sends a strict json_schema and image data URIs", async () => {
    const { calls, fetchImpl } = fakeFetch(200, openaiOk);
    const result = await TRANSPORTS.openai(request(fetchImpl));

    expect(calls[0]!.url).toBe("https://api.openai.com/v1/chat/completions");
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer test-key-0000000000");

    const body = sentBody(calls[0]!);
    expect(body.max_completion_tokens).toBe(512);
    expect(body.reasoning_effort).toBe("low");
    expect(body).not.toHaveProperty("temperature");
    expect(body.response_format).toMatchObject({
      type: "json_schema",
      json_schema: { name: "credit_card_receipt", strict: true },
    });
    const content = (body.messages as Array<{ content: unknown[] }>)[0]!
      .content;
    expect(content[1]).toEqual({
      type: "image_url",
      image_url: { url: "data:image/png;base64,QUJD" },
    });

    expect(JSON.parse(result.text)).toMatchObject({ verdict: "valid" });
    expect(result.usage).toEqual({ inputTokens: 1520, outputTokens: 130 });
  });

  it("treats a refusal as that provider's policy", async () => {
    const { fetchImpl } = fakeFetch(200, {
      ...openaiOk,
      choices: [
        {
          message: {
            role: "assistant",
            content: null,
            refusal: "I cannot help with that.",
          },
          finish_reason: "stop",
        },
      ],
    });
    const failure = await failureOf(TRANSPORTS.openai(request(fetchImpl)));
    expect(failure.kind).toBe("bad_request");
  });

  it("reads insufficient_quota as quota", async () => {
    const { fetchImpl } = fakeFetch(429, openaiQuota);
    const failure = await failureOf(TRANSPORTS.openai(request(fetchImpl)));
    expect(failure.kind).toBe("quota");
  });
});

describe("cut-off and empty answers", () => {
  const cases = [
    ["anthropic", 200, { ...anthropicOk, stop_reason: "max_tokens" }],
    ["anthropic", 200, { ...anthropicOk, content: [] }],
    [
      "openai",
      200,
      {
        ...openaiOk,
        choices: [{ ...openaiOk.choices[0], finish_reason: "length" }],
      },
    ],
    [
      "gemini",
      200,
      {
        ...geminiOk,
        candidates: [{ ...geminiOk.candidates[0], finishReason: "MAX_TOKENS" }],
      },
    ],
    ["gemini", 200, { ...geminiOk, candidates: [{ finishReason: "STOP" }] }],
  ] as const;

  it.each(cases)(
    "%s: fails over instead of reporting bad output",
    async (provider, status, body) => {
      const { fetchImpl } = fakeFetch(status, body);
      const failure = await failureOf(TRANSPORTS[provider](request(fetchImpl)));
      expect(failure.kind).toBe("truncated");
    },
  );

  it("accepts a short plain-text ping", async () => {
    const { fetchImpl } = fakeFetch(200, {
      ...anthropicOk,
      stop_reason: "max_tokens",
      content: [],
    });
    const result = await TRANSPORTS.anthropic(
      request(fetchImpl, { jsonSchema: undefined }),
    );
    expect(result.text).toBe("");
  });
});

describe("reading the response body", () => {
  function bodyFails(error: Error) {
    return (async () => ({
      ok: true,
      status: 200,
      json: async () => {
        throw error;
      },
    })) as unknown as typeof fetch;
  }

  it("maps a timeout while reading the body to timeout", async () => {
    const failure = await failureOf(
      TRANSPORTS.openai(
        request(bodyFails(new DOMException("timed out", "TimeoutError"))),
      ),
    );
    expect(failure.kind).toBe("timeout");
  });

  it("maps an abort while reading the body to timeout", async () => {
    const failure = await failureOf(
      TRANSPORTS.gemini(
        request(bodyFails(new DOMException("aborted", "AbortError"))),
      ),
    );
    expect(failure.kind).toBe("timeout");
  });

  it("maps a non-JSON 200 body (a proxy page) to server so the chain moves on", async () => {
    const failure = await failureOf(
      TRANSPORTS.groq(request(bodyFails(new SyntaxError("Unexpected token")))),
    );
    expect(failure.kind).toBe("server");
  });
});

describe("gemini transport", () => {
  it("keeps today's request shape and counts thinking tokens as output", async () => {
    const { calls, fetchImpl } = fakeFetch(200, geminiOk);
    const result = await TRANSPORTS.gemini(request(fetchImpl));

    expect(calls[0]!.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent",
    );
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["x-goog-api-key"]).toBe("test-key-0000000000");
    const body = sentBody(calls[0]!);
    expect(body.generationConfig).toMatchObject({
      temperature: 0.1,
      responseMimeType: "application/json",
    });
    const parts = (body.contents as Array<{ parts: unknown[] }>)[0]!.parts;
    expect(parts[1]).toEqual({
      inline_data: { mime_type: "image/png", data: "QUJD" },
    });

    expect(JSON.parse(result.text)).toMatchObject({ verdict: "likely_valid" });
    expect(result.usage).toEqual({ inputTokens: 1200, outputTokens: 300 });
  });

  it.each([
    ["a blocked prompt", { promptFeedback: { blockReason: "SAFETY" } }],
    ["a safety stop", { candidates: [{ finishReason: "SAFETY" }] }],
  ])("treats %s as that provider's policy", async (_name, body) => {
    const { fetchImpl } = fakeFetch(200, body);
    const failure = await failureOf(TRANSPORTS.gemini(request(fetchImpl)));
    expect(failure.kind).toBe("bad_request");
  });

  it("sends no output cap unless one is given", async () => {
    const { calls, fetchImpl } = fakeFetch(200, geminiOk);
    await TRANSPORTS.gemini(request(fetchImpl, { maxOutputTokens: undefined }));
    expect(sentBody(calls[0]!).generationConfig).not.toHaveProperty(
      "maxOutputTokens",
    );
  });

  it("reads a 400 invalid key as auth so the next key is tried", async () => {
    const { fetchImpl } = fakeFetch(400, geminiKeyInvalid);
    const failure = await failureOf(TRANSPORTS.gemini(request(fetchImpl)));
    expect(failure.kind).toBe("auth");
  });

  it("reads the free-tier 429 as a rate limit, not spent credits", async () => {
    const { fetchImpl } = fakeFetch(429, geminiQuota);
    const failure = await failureOf(TRANSPORTS.gemini(request(fetchImpl)));
    expect(failure.kind).toBe("rate_limit");
  });
});

describe("groq transport", () => {
  it("uses json_object mode and max_tokens", async () => {
    const { calls, fetchImpl } = fakeFetch(200, groqOk);
    const result = await TRANSPORTS.groq(request(fetchImpl));

    expect(calls[0]!.url).toBe(
      "https://api.groq.com/openai/v1/chat/completions",
    );
    const body = sentBody(calls[0]!);
    expect(body.max_tokens).toBe(512);
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.reasoning_effort).toBe("none");
    expect(body.reasoning_format).toBe("hidden");
    expect(result.usage).toEqual({ inputTokens: 2200, outputTokens: 80 });
  });

  it("turns reasoning off without a reasoning format for a plain text reply", async () => {
    const { calls, fetchImpl } = fakeFetch(200, groqOk);
    await TRANSPORTS.groq(request(fetchImpl, { jsonSchema: undefined }));

    const body = sentBody(calls[0]!);
    expect(body.response_format).toBeUndefined();
    expect(body.reasoning_effort).toBe("none");
    expect(body.reasoning_format).toBeUndefined();
  });
});

describe("failure classification", () => {
  it.each([
    [429, "rate_limit"],
    [401, "auth"],
    [403, "auth"],
    [408, "timeout"],
    [500, "server"],
    [503, "server"],
    [400, "bad_request"],
    [404, "bad_request"],
    [413, "bad_request"],
    [422, "bad_request"],
  ] as const)("maps HTTP %i to %s", async (status, kind) => {
    const { fetchImpl } = fakeFetch(status, { error: { message: "nope" } });
    const failure = await failureOf(TRANSPORTS.openai(request(fetchImpl)));
    expect(failure.kind).toBe(kind);
  });
});

describe("providerAcceptsImage", () => {
  const image = (mimeType: string, bytes = 1_000) => ({
    mimeType,
    base64: "A".repeat(Math.ceil((bytes * 4) / 3)),
  });

  it("lets only Claude and Gemini take PDFs", () => {
    const pdf = image("application/pdf");
    expect(providerAcceptsImage("anthropic", pdf)).toBe(true);
    expect(providerAcceptsImage("gemini", pdf)).toBe(true);
    expect(providerAcceptsImage("openai", pdf)).toBe(false);
    expect(providerAcceptsImage("groq", pdf)).toBe(false);
  });

  it("lets every provider take a small PNG", () => {
    for (const provider of ["anthropic", "openai", "gemini", "groq"] as const) {
      expect(providerAcceptsImage(provider, image("image/png"))).toBe(true);
    }
  });

  it("keeps Claude for a 3.5 MB photo and drops it for a 4.5 MB photo", () => {
    expect(
      providerAcceptsImage("anthropic", image("image/jpeg", 3_500_000)),
    ).toBe(true);
    expect(
      providerAcceptsImage("anthropic", image("image/jpeg", 4_500_000)),
    ).toBe(false);
  });

  it("leaves out a provider whose image limit the photo exceeds", () => {
    const photo = image("image/jpeg", 6_000_000);
    expect(providerAcceptsImage("anthropic", photo)).toBe(false);
    expect(providerAcceptsImage("groq", photo)).toBe(false);
    expect(providerAcceptsImage("openai", photo)).toBe(true);
    expect(providerAcceptsImage("gemini", photo)).toBe(true);
  });
});
