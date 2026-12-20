import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";

process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:1/test";
mock.module("server-only", () => ({}));

const { soaAiExtractService } = await import("./soa-ai-extract.service");
const { aiApiKeyService } = await import("./ai-api-key.service");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const realFetch = globalThis.fetch;
let requests: { url: string; body: { model: string } }[];

beforeEach(() => {
  requests = [];
  spyOn(aiApiKeyService, "getUserKeysSnapshot").mockResolvedValue({
    anthropic: [],
    openai: [],
    gemini: [],
    groq: ["groq-key-0000000000"],
  });
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    requests.push({ url, body: JSON.parse(String(init.body)) });
    return new Response("{}", { status: 500 });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  mock.restore();
});

describe("soaAiExtractService Groq fallback", () => {
  test("text extraction asks the live Groq model", async () => {
    await soaAiExtractService.extractFromText("user-1", "statement text", []);
    expect(requests.map((r) => r.url)).toEqual([GROQ_URL]);
    expect(requests[0]!.body.model).toBe("qwen/qwen3.8-27b");
  });

  test("image extraction asks the live Groq model", async () => {
    await soaAiExtractService.extractFromImage(
      "user-1",
      Buffer.from([1, 2, 3]),
      "image/png",
      [],
    );
    expect(requests.map((r) => r.url)).toEqual([GROQ_URL]);
    expect(requests[0]!.body.model).toBe("qwen/qwen3.8-27b");
  });
});
