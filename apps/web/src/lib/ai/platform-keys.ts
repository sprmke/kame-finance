import { parseCommaSeparatedKeys } from "./keys-input";
import { mapProviders, type AiKeyProvider } from "./types";

type Env = Record<string, string | undefined>;

const ENV_NAMES: Record<AiKeyProvider, [string, string]> = {
  anthropic: ["ANTHROPIC_API_KEY", "ANTHROPIC_API_KEYS"],
  openai: ["OPENAI_API_KEY", "OPENAI_API_KEYS"],
  gemini: ["GEMINI_API_KEY", "GEMINI_API_KEYS"],
  groq: ["GROQ_API_KEY", "GROQ_API_KEYS"],
};

/** Platform defaults from env, used only when `AI_PLATFORM_KEYS=on`. A provider without a key is left out of the chain. */
export function readPlatformKeys(
  env: Env = process.env,
): Record<AiKeyProvider, string[]> {
  const enabled = env.AI_PLATFORM_KEYS?.trim().toLowerCase() === "on";
  return mapProviders((provider) => {
    if (!enabled) return [];
    const [single, many] = ENV_NAMES[provider];
    return [
      ...new Set([
        ...parseCommaSeparatedKeys(env[single] ?? ""),
        ...parseCommaSeparatedKeys(env[many] ?? ""),
      ]),
    ];
  });
}

/** Keys a user saved in Settings win over the platform default for the same provider. */
export function mergeProviderKeys(
  user: Record<AiKeyProvider, string[]>,
  platform: Record<AiKeyProvider, string[]>,
): Record<AiKeyProvider, string[]> {
  return mapProviders((provider) =>
    user[provider].length > 0 ? user[provider] : platform[provider],
  );
}
