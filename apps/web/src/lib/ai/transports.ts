import {
  AiProviderError,
  classifyHttpFailure,
  toAiProviderError,
} from "./errors";
import { GROQ_JSON_MODE, GROQ_NO_REASONING } from "./receipt-chain";
import type { AiKeyProvider } from "./types";

export type VisionImage = { base64: string; mimeType: string };

export type JsonSchemaSpec = { name: string; schema: Record<string, unknown> };

export type TransportRequest = {
  apiKey: string;
  model: string;
  prompt: string;
  images: VisionImage[];
  timeoutMs: number;
  maxOutputTokens?: number;
  /** Omit for a plain text reply (key verification). */
  jsonSchema?: JsonSchemaSpec;
  fetchImpl?: typeof fetch;
};

export type TransportUsage = { inputTokens: number; outputTokens: number };

export type TransportResult = { text: string; usage: TransportUsage };

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";

const POLICY_FINISH_REASONS = new Set([
  "SAFETY",
  "PROHIBITED_CONTENT",
  "BLOCKLIST",
  "SPII",
]);

const RASTER_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

/** Largest base64 payload per image that the provider accepts. */
const MAX_BASE64_CHARS: Partial<Record<AiKeyProvider, number>> = {
  anthropic: 5 * 1024 * 1024,
  openai: 27_000_000,
  groq: 4_000_000,
};

/**
 * Gemini takes any inline file, Claude adds PDFs, OpenAI and Groq take raster images only.
 * A provider that would answer 400 for an oversized image is left out so the chain can use the next one.
 */
export function providerAcceptsImage(
  provider: AiKeyProvider,
  image: VisionImage,
): boolean {
  const { mimeType } = image;
  if (image.base64.length > (MAX_BASE64_CHARS[provider] ?? Infinity)) {
    return false;
  }
  if (provider === "gemini") return true;
  if (provider === "anthropic" && mimeType === "application/pdf") return true;
  return RASTER_MIME_TYPES.has(mimeType);
}

async function postJson<T>(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  req: TransportRequest,
): Promise<T> {
  const res = await (req.fetchImpl ?? fetch)(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(req.timeoutMs),
  });
  if (!res.ok) {
    throw classifyHttpFailure(res.status, await res.text().catch(() => ""));
  }
  try {
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new AiProviderError("server", "Response was not JSON");
    }
    throw toAiProviderError(err);
  }
}

/** A JSON answer that is empty or cut off at the token limit fails over; a plain-text ping may be short. */
function checkComplete(req: TransportRequest, text: string, cutOff: boolean) {
  if (req.jsonSchema && (cutOff || !text.trim())) {
    throw new AiProviderError("truncated", "Answer was empty or cut off");
  }
}

type AnthropicResponse = {
  content?: Array<{ type: string; text?: string }>;
  stop_reason?: string;
  usage?: { input_tokens?: number; output_tokens?: number };
};

async function callAnthropic(req: TransportRequest): Promise<TransportResult> {
  const media = req.images.map((image) =>
    image.mimeType === "application/pdf"
      ? {
          type: "document",
          source: {
            type: "base64",
            media_type: image.mimeType,
            data: image.base64,
          },
        }
      : {
          type: "image",
          source: {
            type: "base64",
            media_type: image.mimeType,
            data: image.base64,
          },
        },
  );
  const body = await postJson<AnthropicResponse>(
    ANTHROPIC_URL,
    { "x-api-key": req.apiKey, "anthropic-version": "2023-06-01" },
    {
      model: req.model,
      max_tokens: req.maxOutputTokens ?? 4096,
      messages: [
        {
          role: "user",
          content: [...media, { type: "text", text: req.prompt }],
        },
      ],
      output_config: {
        effort: "low",
        ...(req.jsonSchema
          ? { format: { type: "json_schema", schema: req.jsonSchema.schema } }
          : {}),
      },
    },
    req,
  );
  if (body.stop_reason === "refusal") {
    throw new AiProviderError("bad_request", "Claude declined the request");
  }
  const text = body.content?.find((block) => block.type === "text")?.text ?? "";
  checkComplete(req, text, body.stop_reason === "max_tokens");
  return {
    text,
    usage: {
      inputTokens: body.usage?.input_tokens ?? 0,
      outputTokens: body.usage?.output_tokens ?? 0,
    },
  };
}

type ChatCompletionResponse = {
  choices?: Array<{
    message?: { content?: string | null; refusal?: string | null };
    finish_reason?: string;
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

async function callChatCompletions(
  url: string,
  extra: Record<string, unknown>,
  req: TransportRequest,
): Promise<TransportResult> {
  const body = await postJson<ChatCompletionResponse>(
    url,
    { Authorization: `Bearer ${req.apiKey}` },
    {
      model: req.model,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: req.prompt },
            ...req.images.map((image) => ({
              type: "image_url",
              image_url: {
                url: `data:${image.mimeType};base64,${image.base64}`,
              },
            })),
          ],
        },
      ],
      ...extra,
    },
    req,
  );
  const refusal = body.choices?.[0]?.message?.refusal;
  if (refusal) throw new AiProviderError("bad_request", refusal.slice(0, 240));
  const text = body.choices?.[0]?.message?.content ?? "";
  checkComplete(req, text, body.choices?.[0]?.finish_reason === "length");
  return {
    text,
    usage: {
      inputTokens: body.usage?.prompt_tokens ?? 0,
      outputTokens: body.usage?.completion_tokens ?? 0,
    },
  };
}

function callOpenAi(req: TransportRequest): Promise<TransportResult> {
  return callChatCompletions(
    OPENAI_URL,
    {
      max_completion_tokens: req.maxOutputTokens,
      reasoning_effort: "low",
      ...(req.jsonSchema
        ? {
            response_format: {
              type: "json_schema",
              json_schema: {
                name: req.jsonSchema.name,
                strict: true,
                schema: req.jsonSchema.schema,
              },
            },
          }
        : {}),
    },
    req,
  );
}

function callGroq(req: TransportRequest): Promise<TransportResult> {
  return callChatCompletions(
    GROQ_URL,
    {
      temperature: 0.1,
      max_tokens: req.maxOutputTokens,
      ...GROQ_NO_REASONING,
      ...(req.jsonSchema ? GROQ_JSON_MODE : {}),
    },
    req,
  );
}

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
};

async function callGemini(req: TransportRequest): Promise<TransportResult> {
  const body = await postJson<GeminiResponse>(
    `${GEMINI_URL}/${req.model}:generateContent`,
    { "x-goog-api-key": req.apiKey },
    {
      contents: [
        {
          parts: [
            { text: req.prompt },
            ...req.images.map((image) => ({
              inline_data: { mime_type: image.mimeType, data: image.base64 },
            })),
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        ...(req.maxOutputTokens
          ? { maxOutputTokens: req.maxOutputTokens }
          : {}),
        ...(req.jsonSchema ? { responseMimeType: "application/json" } : {}),
      },
    },
    req,
  );
  const finishReason = body.candidates?.[0]?.finishReason;
  if (
    body.promptFeedback?.blockReason ||
    (finishReason && POLICY_FINISH_REASONS.has(finishReason))
  ) {
    throw new AiProviderError("bad_request", "Gemini blocked the request");
  }
  const text = body.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  checkComplete(req, text, body.candidates?.[0]?.finishReason === "MAX_TOKENS");
  return {
    text,
    usage: {
      inputTokens: body.usageMetadata?.promptTokenCount ?? 0,
      outputTokens:
        (body.usageMetadata?.candidatesTokenCount ?? 0) +
        (body.usageMetadata?.thoughtsTokenCount ?? 0),
    },
  };
}

export const TRANSPORTS: Record<
  AiKeyProvider,
  (req: TransportRequest) => Promise<TransportResult>
> = {
  anthropic: callAnthropic,
  openai: callOpenAi,
  gemini: callGemini,
  groq: callGroq,
};
