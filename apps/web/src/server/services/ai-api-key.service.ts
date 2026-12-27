import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { resolveKeysFromInput } from "@/lib/ai/keys-input";
import {
  AI_KEY_PROVIDERS,
  mapProviders,
  type AiKeyProvider,
  type AiKeysFormConfig,
  type UserAiKeysSnapshot,
} from "@/lib/ai/types";
import { db } from "@/lib/db";
import { aiApiKeys } from "@/lib/db/schema";
import { encryptSecret, tryDecryptSecret } from "@/lib/utils/encryption";

const providerSchema = z.enum(AI_KEY_PROVIDERS);

const saveSchema = z.object({
  provider: providerSchema,
  keys: z.string(),
});

function decryptRowKey(keyEncrypted: string): string | null {
  return tryDecryptSecret(keyEncrypted);
}

async function getProviderRows(userId: string, provider: AiKeyProvider) {
  return db.query.aiApiKeys.findMany({
    where: and(eq(aiApiKeys.userId, userId), eq(aiApiKeys.provider, provider)),
    orderBy: [asc(aiApiKeys.createdAt)],
  });
}

async function getProviderPlainKeys(
  userId: string,
  provider: AiKeyProvider,
): Promise<string[]> {
  const rows = await getProviderRows(userId, provider);
  const keys: string[] = [];
  for (const row of rows) {
    const plain = decryptRowKey(row.keyEncrypted);
    if (plain) keys.push(plain);
  }
  return keys;
}

function resolveKeysOrThrow(raw: string, existingKeys: string[]) {
  try {
    return resolveKeysFromInput(raw, existingKeys);
  } catch (err) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: err instanceof Error ? err.message : "Invalid API keys",
    });
  }
}

/** Per-user AI keys from Settings (`ai_api_keys`). Platform env keys are merged in by the feature that calls the model. */
export const aiApiKeyService = {
  async getUserKeysSnapshot(userId: string): Promise<UserAiKeysSnapshot> {
    const entries = await Promise.all(
      AI_KEY_PROVIDERS.map(
        async (provider) =>
          [provider, await getProviderPlainKeys(userId, provider)] as const,
      ),
    );
    const keys = new Map(entries);
    return mapProviders((provider) => keys.get(provider) ?? []);
  },

  async hasGeminiOrGroqKeys(userId: string): Promise<boolean> {
    const [gemini, groq] = await Promise.all([
      getProviderPlainKeys(userId, "gemini"),
      getProviderPlainKeys(userId, "groq"),
    ]);
    return gemini.length > 0 || groq.length > 0;
  },

  async getFormConfig(
    userId: string,
    models: Record<AiKeyProvider, string>,
  ): Promise<AiKeysFormConfig> {
    const rows = await db.query.aiApiKeys.findMany({
      where: eq(aiApiKeys.userId, userId),
      orderBy: [asc(aiApiKeys.createdAt)],
    });

    let secretsUnavailable = false;
    const counts = mapProviders(() => 0);
    for (const row of rows) {
      if (!decryptRowKey(row.keyEncrypted)) {
        secretsUnavailable = true;
      } else {
        counts[row.provider] += 1;
      }
    }

    return {
      providers: mapProviders((provider) => ({
        model: models[provider],
        keyCount: counts[provider],
      })),
      secretsUnavailable,
    };
  },

  async resolveKeysForProvider(
    userId: string,
    provider: AiKeyProvider,
    keysInput?: string,
  ): Promise<string[]> {
    if (keysInput !== undefined) {
      const existing = await getProviderPlainKeys(userId, provider);
      return resolveKeysOrThrow(keysInput, existing);
    }
    return getProviderPlainKeys(userId, provider);
  },

  async save(userId: string, input: z.infer<typeof saveSchema>) {
    const data = saveSchema.parse(input);
    const trimmed = data.keys.trim();
    if (!trimmed) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Enter API keys to save",
      });
    }

    const existing = await getProviderPlainKeys(userId, data.provider);
    const resolved = resolveKeysOrThrow(trimmed, existing);

    await db.transaction(async (tx) => {
      await tx
        .delete(aiApiKeys)
        .where(
          and(
            eq(aiApiKeys.userId, userId),
            eq(aiApiKeys.provider, data.provider),
          ),
        );

      for (const apiKey of resolved) {
        await tx.insert(aiApiKeys).values({
          userId,
          provider: data.provider,
          label: null,
          keyEncrypted: encryptSecret(apiKey),
        });
      }
    });

    return { keyCount: resolved.length };
  },
};
