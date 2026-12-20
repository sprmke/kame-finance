import { z } from "zod";

import { RECEIPT_STEPS } from "@/lib/ai/receipt-chain";
import { AI_KEY_PROVIDERS, mapProviders } from "@/lib/ai/types";
import { protectedProcedure, router } from "@/server/trpc";
import { aiApiKeyService } from "@/server/services/ai-api-key.service";
import { verifyAiApiKey } from "@/server/services/receipt-validation.service";

const providerSchema = z.enum(AI_KEY_PROVIDERS);

export const aiKeysRouter = router({
  getFormConfig: protectedProcedure.query(async ({ ctx }) =>
    aiApiKeyService.getFormConfig(
      ctx.user.id,
      mapProviders((provider) => RECEIPT_STEPS[provider].model),
    ),
  ),

  save: protectedProcedure
    .input(
      z.object({
        provider: providerSchema,
        keys: z.string(),
      }),
    )
    .mutation(({ ctx, input }) => aiApiKeyService.save(ctx.user.id, input)),

  verify: protectedProcedure
    .input(
      z.object({
        provider: providerSchema,
        keys: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const resolved = await aiApiKeyService.resolveKeysForProvider(
        ctx.user.id,
        input.provider,
        input.keys,
      );

      if (resolved.length === 0) {
        return {
          provider: input.provider,
          results: [],
        };
      }

      const results = await Promise.all(
        resolved.map(async (apiKey, index) => ({
          ...(await verifyAiApiKey(input.provider, apiKey)),
          index,
        })),
      );

      return {
        provider: input.provider,
        results,
      };
    }),
});
