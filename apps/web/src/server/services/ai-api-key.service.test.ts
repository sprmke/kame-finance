import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";

process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:1/test";
mock.module("server-only", () => ({}));

const { aiApiKeyService } = await import("./ai-api-key.service");
const { db } = await import("@/lib/db");
const { encryptSecret } = await import("@/lib/utils/encryption");

function row(provider: string, key: string) {
  return { provider, keyEncrypted: encryptSecret(key) };
}

afterEach(() => {
  mock.restore();
});

describe("hasGeminiOrGroqKeys", () => {
  test("reads only the gemini and groq rows", async () => {
    const findMany = spyOn(db.query.aiApiKeys, "findMany").mockResolvedValue([
      row("groq", "groq-key-0000000000"),
    ] as never);

    expect(await aiApiKeyService.hasGeminiOrGroqKeys("user-1")).toBe(true);
    expect(findMany).toHaveBeenCalledTimes(2);
  });

  test("is false when neither provider has a readable key", async () => {
    spyOn(db.query.aiApiKeys, "findMany").mockResolvedValue([
      { provider: "gemini", keyEncrypted: "not-decryptable" },
    ] as never);

    expect(await aiApiKeyService.hasGeminiOrGroqKeys("user-1")).toBe(false);
  });
});
