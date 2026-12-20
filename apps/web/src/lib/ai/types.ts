export const AI_KEY_PROVIDERS = [
  "anthropic",
  "openai",
  "gemini",
  "groq",
] as const;
export type AiKeyProvider = (typeof AI_KEY_PROVIDERS)[number];

export function mapProviders<T>(
  fn: (provider: AiKeyProvider) => T,
): Record<AiKeyProvider, T> {
  return {
    anthropic: fn("anthropic"),
    openai: fn("openai"),
    gemini: fn("gemini"),
    groq: fn("groq"),
  };
}

export const AI_PROVIDER_LABELS: Record<AiKeyProvider, string> = {
  anthropic: "Claude",
  openai: "OpenAI",
  gemini: "Gemini",
  groq: "Groq",
};

export type AiApiKeyVerifyResult = {
  ok: boolean;
  provider: AiKeyProvider;
  model: string;
  latencyMs?: number;
  statusCode?: number;
  error?: string;
  index?: number;
};

export type UserAiKeysSnapshot = Record<AiKeyProvider, string[]>;

export type AiKeysFormConfig = {
  providers: Record<AiKeyProvider, { model: string; keyCount: number }>;
  secretsUnavailable: boolean;
};

export type AiKeysVerifySummary = {
  provider: AiKeyProvider;
  results: AiApiKeyVerifyResult[];
};
