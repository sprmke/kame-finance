import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

import type { AiKeyProvider } from "@/lib/ai/types";

process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:1/test";
mock.module("server-only", () => ({}));

const { aiApiKeyService } = await import("./ai-api-key.service");
const { db } = await import("@/lib/db");
const { encryptSecret } = await import("@/lib/utils/encryption");

function row(provider: AiKeyProvider, keyEncrypted: string) {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    userId: "user-1",
    provider,
    label: null,
    keyEncrypted,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  };
}

afterEach(() => {
  mock.restore();
});

describe("hasGeminiOrGroqKeys", () => {
  test("reads only the gemini and groq rows", async () => {
    const findMany = spyOn(db.query.aiApiKeys, "findMany").mockResolvedValue([
      row("groq", encryptSecret("groq-key-0000000000")),
    ]);

    expect(await aiApiKeyService.hasGeminiOrGroqKeys("user-1")).toBe(true);
    expect(findMany).toHaveBeenCalledTimes(2);
    const dialect = new PgDialect();
    const queried = findMany.mock.calls.map(([config]) =>
      dialect.sqlToQuery(config?.where as SQL).params.slice(1),
    );
    expect(queried).toEqual([["gemini"], ["groq"]]);
  });

  test("is false when neither provider has a readable key", async () => {
    spyOn(db.query.aiApiKeys, "findMany").mockResolvedValue([
      row("gemini", "not-decryptable"),
    ]);

    expect(await aiApiKeyService.hasGeminiOrGroqKeys("user-1")).toBe(false);
  });
});
