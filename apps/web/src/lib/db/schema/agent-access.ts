import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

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
