import { z } from "zod";

import {
  AGENT_ACCESS_LEVELS,
  AGENT_TOKEN_DEFAULT_DAYS,
  AGENT_TOKEN_MAX_DAYS,
  AGENT_TOKEN_MIN_DAYS,
} from "@/lib/agent-access/access";
import { protectedProcedure, router } from "@/server/trpc";
import { agentTokenService } from "@/server/services/agent-token.service";

export const agentTokensRouter = router({
  list: protectedProcedure.query(({ ctx }) =>
    agentTokenService.list(ctx.user.id),
  ),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(64),
        access: z.enum(AGENT_ACCESS_LEVELS),
        expiresInDays: z
          .number()
          .int()
          .min(AGENT_TOKEN_MIN_DAYS)
          .max(AGENT_TOKEN_MAX_DAYS)
          .default(AGENT_TOKEN_DEFAULT_DAYS),
      }),
    )
    .mutation(({ ctx, input }) => agentTokenService.create(ctx.user.id, input)),

  revoke: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(({ ctx, input }) =>
      agentTokenService.revoke(ctx.user.id, input.id),
    ),
});
