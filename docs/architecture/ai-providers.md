# AI providers (receipt validation)

Receipt validation tries providers in this order and uses the first one that answers:

1. Claude (`claude-sonnet-5-5`)
2. OpenAI (`gpt-5.5`)
3. Gemini (`gemini-3.5-flash-lite`)
4. Groq (`qwen/qwen3.8-27b`)

The order, models, prices (USD per 1M tokens, checked Dec 20, 2026) and timeouts live in `apps/web/src/lib/ai/receipt-chain.ts`. Groq's `llama-4-scout` was shut down on Jul 17, 2026, so the receipt step uses `qwen/qwen3.8-27b`.

## Keys

- Users add keys in Settings > Receipt AI (stored encrypted in `ai_api_keys`).
- The platform can supply defaults with `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`. Each also has a `*_API_KEYS` form for several comma-separated keys. They are ignored unless `AI_PLATFORM_KEYS=on`, because every signed-in user would spend them.
- For one provider, the user's keys win over the platform keys. A provider with no key is skipped.
- With only Gemini keys (and `AI_PLATFORM_KEYS` off), the chain is just Gemini. Differences from before: a 400 no longer tries the next Gemini key, an unreadable answer stops the chain, and a multi-image receipt times out at 45 seconds per attempt (60 before). Gemini has no output cap, as before.

## Failover rules

| Failure                                                                                                                                                                                          | What happens                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Credits used up, 429, 5xx (including 529), timeout (also while reading the body), network error, 401/403, a 400 that says the API key is invalid, a 200 response that is not JSON (a proxy page) | Next key, then next provider, at once                                     |
| Any other 400, a provider refusal, a 404 (retired model), a 413, an empty or cut-off answer                                                                                                      | Next provider (the next key of the same provider would fail the same way) |
| Output that is not valid JSON                                                                                                                                                                    | The chain stops and the receipt is marked "not checked"                   |
| Credits used up (Claude credit balance, OpenAI `insufficient_quota`, HTTP 402)                                                                                                                   | The key is skipped on this server instance for 10 minutes                 |
| A revoked or invalid key (401/403, or a 400 that says the API key is invalid)                                                                                                                    | The key is skipped on this server instance for 2 minutes                  |

A receipt has one 55 second deadline for the whole chain, so failover never stacks timeouts. A batch upload runs in the tRPC route (`maxDuration = 300`) and has its own 270 second budget, with an end time fixed when the batch starts so file reads and image prep count against it: each receipt gets 55 seconds or what is left of the batch, and once less than 3 seconds is left, or a storage read outlasts the batch, the remaining receipts are marked "not checked" (skip reason `out_of_time`). A "one payment" group with any unchecked receipt records no payment and no amount; the upload dialog warns with the count and the reason. A provider is left out of the chain for a receipt it cannot take: PDFs skip OpenAI and Groq (images only), and an image over 5 MB (base64) skips Claude and over 4 MB (base64) skips Groq.

The answering provider, model and cost are returned on the validation result (`provider`, `model`, `costUsd`) and logged. `costUsd` covers the answering call only: tokens billed for a cut-off answer or a refusal before failover are not counted. Categorization and SOA extraction still use only user Gemini/Groq keys, in that order. Their Groq fallback calls the same `GROQ_MODEL` constant (`qwen/qwen3.8-27b`), exported from `receipt-chain.ts`. Every Groq request also sends `reasoning_effort: "none"` and, in JSON mode, `reasoning_format: "hidden"`, so Qwen's reasoning tokens do not use up `max_tokens`.

On Settings > Receipt AI the four panels stay in one column below the `xl` breakpoint (1280px), as the page had before.
