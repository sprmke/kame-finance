# AI providers (receipt validation)

Receipt validation tries providers in this order and uses the first one that answers:

1. Claude (`claude-sonnet-5-5`)
2. OpenAI (`gpt-5.5`)
3. Gemini (`gemini-2.5-flash`)
4. Groq (`qwen/qwen3.8-27b`)

The order, models, prices (USD per 1M tokens, checked Dec 20, 2026) and timeouts live in `apps/web/src/lib/ai/receipt-chain.ts`. Groq's `llama-4-scout` was shut down on Jul 17, 2026, so the receipt step uses `qwen/qwen3.8-27b`.

## Keys

- Users add keys in Settings > Receipt AI (stored encrypted in `ai_api_keys`).
- The platform can supply defaults with `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`. Each also has a `*_API_KEYS` form for several comma-separated keys.
- For one provider, the user's keys win over the platform keys. A provider with no key is skipped.
- With only Gemini keys, the chain is just Gemini and behaves as before.

## Failover rules

| Failure                                                                             | What happens                                              |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Credits or quota used up, 429, 5xx (including 529), timeout, network error, 401/403 | Next key, then next provider, at once                     |
| 400 or output that is not valid JSON                                                | The chain stops and the receipt is marked "not checked"   |
| Credits or quota used up                                                            | The key is skipped on this server instance for 10 minutes |

A receipt has one 55 second deadline for the whole chain, so failover never stacks timeouts. PDFs skip OpenAI and Groq (they take images only).

The answering provider, model and cost are returned on the validation result (`provider`, `model`, `costUsd`) and logged. Categorization and SOA extraction still use only user Gemini/Groq keys.
