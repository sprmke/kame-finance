import { afterEach, describe, expect, mock, test } from "bun:test";

process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:1/test";
mock.module("server-only", () => ({}));

const { callGroqText } = await import("./transaction-category-ai.service");

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("callGroqText", () => {
  test("asks the live Groq model and returns its answer", async () => {
    let sent: { url: string; body: Record<string, unknown> } | undefined;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      sent = { url, body: JSON.parse(String(init.body)) };
      return Response.json({
        choices: [{ message: { content: '{"ok":true}' } }],
      });
    }) as unknown as typeof fetch;

    const text = await callGroqText("groq-key-0000000000", "prompt", 256);

    expect(sent?.url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(sent?.body).toMatchObject({
      model: "qwen/qwen3.8-27b",
      response_format: { type: "json_object" },
      reasoning_effort: "none",
      reasoning_format: "hidden",
    });
    expect(text).toBe('{"ok":true}');
  });
});
