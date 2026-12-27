import "server-only";

import { TRPCError } from "@trpc/server";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";

import {
  parseScopes,
  scopesForAccess,
  type AgentAccessLevel,
  type AgentScope,
} from "@/lib/agent-access/access";
import {
  agentTokenDisplayPrefix,
  generateAgentToken,
  hashAgentToken,
} from "@/lib/agent-access/token";
import { db } from "@/lib/db";
import { agentTokens, agentWriteEvents, users } from "@/lib/db/schema";

const DAY_MS = 86_400_000;
const RATE_WINDOW_MS = 60_000;
export const AGENT_REQUESTS_PER_MINUTE = 120;
const MAX_ACTIVE_TOKENS = 20;
/** Long enough to see why an agent stopped working, then the row leaves the list. */
const EXPIRED_SHOWN_MS = 30 * 86_400_000;

export type AgentCaller = {
  tokenId: string;
  userId: string;
  accountLabel: string;
  scopes: AgentScope[];
  rateLimited: boolean;
};

const publicColumns = {
  id: agentTokens.id,
  name: agentTokens.name,
  tokenPrefix: agentTokens.tokenPrefix,
  scopes: agentTokens.scopes,
  expiresAt: agentTokens.expiresAt,
  lastUsedAt: agentTokens.lastUsedAt,
  createdAt: agentTokens.createdAt,
};

export const agentTokenService = {
  async list(userId: string) {
    return db
      .select(publicColumns)
      .from(agentTokens)
      .where(
        and(
          eq(agentTokens.userId, userId),
          isNull(agentTokens.revokedAt),
          gt(agentTokens.expiresAt, new Date(Date.now() - EXPIRED_SHOWN_MS)),
        ),
      )
      .orderBy(desc(agentTokens.createdAt));
  },

  /** The only place the plain token exists. It is returned once and never stored. */
  async create(
    userId: string,
    input: { name: string; access: AgentAccessLevel; expiresInDays: number },
  ) {
    return db.transaction(async (tx) => {
      // Creates for one person take turns, so two at once cannot pass the limit.
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
      const active = await tx.$count(
        agentTokens,
        and(
          eq(agentTokens.userId, userId),
          isNull(agentTokens.revokedAt),
          gt(agentTokens.expiresAt, new Date()),
        ),
      );
      if (active >= MAX_ACTIVE_TOKENS) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Too many tokens. Revoke one first.",
        });
      }

      const token = generateAgentToken();
      const [row] = await tx
        .insert(agentTokens)
        .values({
          userId,
          name: input.name,
          tokenHash: hashAgentToken(token),
          tokenPrefix: agentTokenDisplayPrefix(token),
          scopes: scopesForAccess(input.access),
          expiresAt: new Date(Date.now() + input.expiresInDays * DAY_MS),
        })
        .returning(publicColumns);
      return { ...row!, token };
    });
  },

  async revoke(userId: string, id: string) {
    const [row] = await db
      .update(agentTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(agentTokens.id, id),
          eq(agentTokens.userId, userId),
          isNull(agentTokens.revokedAt),
        ),
      )
      .returning({ id: agentTokens.id });
    if (!row) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Token not found" });
    }
    return row;
  },

  /**
   * The user behind a live token, or null. One statement checks the token,
   * records its use and counts the request, so parallel requests cannot slip
   * past the limit.
   */
  async resolve(token: string): Promise<AgentCaller | null> {
    const now = new Date();
    const windowFloor = new Date(now.getTime() - RATE_WINDOW_MS);
    const inWindow = gt(agentTokens.windowStartedAt, windowFloor);
    const [row] = await db
      .update(agentTokens)
      .set({
        lastUsedAt: now,
        windowStartedAt: sql`case when ${inWindow} then ${agentTokens.windowStartedAt} else ${sql.param(now, agentTokens.windowStartedAt)}::timestamp end`,
        windowCount: sql`case when ${inWindow} then ${agentTokens.windowCount} + 1 else 1 end`,
      })
      .from(users)
      .where(
        and(
          eq(agentTokens.tokenHash, hashAgentToken(token)),
          isNull(agentTokens.revokedAt),
          gt(agentTokens.expiresAt, now),
          eq(users.id, agentTokens.userId),
          isNull(users.deletedAt),
        ),
      )
      .returning({
        tokenId: agentTokens.id,
        userId: agentTokens.userId,
        scopes: agentTokens.scopes,
        windowCount: agentTokens.windowCount,
        accountLabel: sql<string>`coalesce(nullif(${users.name}, ''), ${users.email})`,
      });
    if (!row) return null;
    const { windowCount, scopes, ...caller } = row;
    return {
      ...caller,
      scopes: parseScopes(scopes),
      rateLimited: windowCount > AGENT_REQUESTS_PER_MINUTE,
    };
  },

  /** Recorded before the write runs, so a crash still leaves a trace. */
  async startWriteEvent(
    caller: AgentCaller,
    event: { operation: string; path: string },
  ): Promise<string> {
    const [row] = await db
      .insert(agentWriteEvents)
      .values({ userId: caller.userId, tokenId: caller.tokenId, ...event })
      .returning({ id: agentWriteEvents.id });
    return row!.id;
  },

  async finishWriteEvent(id: string, status: number) {
    await db
      .update(agentWriteEvents)
      .set({ status })
      .where(eq(agentWriteEvents.id, id));
  },
};
