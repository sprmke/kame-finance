import { relations } from "drizzle-orm";
import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";

import { soaStatements } from "./credit-cards";
import { users } from "./users";

/** One user's access tokens for their own AI agent. Only the hash is stored. */
export const agentTokens = pgTable(
  "agent_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 64 }).notNull(),
    /** SHA-256 hex of the full token. */
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    /** First characters of the token, so a person can tell tokens apart. */
    tokenPrefix: varchar("token_prefix", { length: 24 }).notNull(),
    /** `read` or `read write`. */
    scopes: varchar("scopes", { length: 32 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    lastUsedAt: timestamp("last_used_at"),
    revokedAt: timestamp("revoked_at"),
    /** Fixed one-minute window behind the per-token rate limit. */
    windowStartedAt: timestamp("window_started_at"),
    windowCount: integer("window_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("agent_tokens_user_idx").on(table.userId)],
).enableRLS();

/** Every listed write a live token attempts. Never holds request or response bodies. */
export const agentWriteEvents = pgTable(
  "agent_write_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenId: uuid("token_id")
      .notNull()
      .references(() => agentTokens.id, { onDelete: "cascade" }),
    operation: varchar("operation", { length: 64 }).notNull(),
    path: varchar("path", { length: 255 }).notNull(),
    /** HTTP status. Null when the write started and never finished. */
    status: integer("status"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("agent_write_events_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
    index("agent_write_events_token_idx").on(table.tokenId),
  ],
).enableRLS();

/**
 * One row per statement file an agent has sent, so the same mail is saved once.
 * The unique key also settles two requests that arrive together.
 */
export const agentSoaIngests = pgTable(
  "agent_soa_ingests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gmailMessageId: varchar("gmail_message_id", { length: 128 }).notNull(),
    /** SHA-256 hex of the file. */
    contentHash: varchar("content_hash", { length: 64 }).notNull(),
    /** Changes with every attempt, so only the attempt that holds the row can finish it. */
    claimId: uuid("claim_id").notNull(),
    claimedAt: timestamp("claimed_at").notNull().defaultNow(),
    /** Null while the attempt runs. */
    savedAt: timestamp("saved_at"),
    /** Null again when the statement is deleted, and then the file can be sent again. */
    statementId: uuid("statement_id").references(() => soaStatements.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    unique("agent_soa_ingests_file_unique").on(
      table.userId,
      table.gmailMessageId,
      table.contentHash,
    ),
    index("agent_soa_ingests_statement_idx").on(table.statementId),
  ],
).enableRLS();

export const agentSoaIngestsRelations = relations(
  agentSoaIngests,
  ({ one }) => ({
    statement: one(soaStatements, {
      fields: [agentSoaIngests.statementId],
      references: [soaStatements.id],
    }),
  }),
);
