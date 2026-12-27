import { mock } from "bun:test";
import { join } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

import type { db as AppDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const migrationsFolder = join(import.meta.dir, "../../drizzle/migrations");

/** Blank values keep a developer's own Google, Supabase and AI settings out of the tests. */
const TEST_ENV = {
  DATABASE_URL: "postgresql://test:test@127.0.0.1:1/test",
  AUTH_SECRET: "test-only-auth-secret-at-least-32-characters",
  ENCRYPTION_KEY: "test-only-encryption-key-at-least-32-chars",
  NEXT_PUBLIC_APP_URL: "http://localhost:3005",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  SUPABASE_URL: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  ANTHROPIC_API_KEY: "",
  ANTHROPIC_API_KEYS: "",
  OPENAI_API_KEY: "",
  OPENAI_API_KEYS: "",
  GEMINI_API_KEY: "",
  GEMINI_API_KEYS: "",
  GROQ_API_KEY: "",
  GROQ_API_KEYS: "",
};

/**
 * Point `@/lib/db` at a throwaway database with the real migrations applied.
 * In-process by default, so CI needs no server. Set `TEST_DATABASE_URL` to an
 * empty Postgres database to run the same tests with real parallel connections.
 */
export async function setUpTestDatabase(): Promise<typeof AppDb> {
  Object.assign(process.env, TEST_ENV);
  mock.module("server-only", () => ({}));

  const url = process.env.TEST_DATABASE_URL;
  let db: typeof AppDb;
  if (url) {
    const postgresDb = drizzlePostgres(postgres(url, { onnotice() {} }), {
      schema,
    });
    await migratePostgres(postgresDb, { migrationsFolder });
    db = postgresDb;
  } else {
    const pgliteDb = drizzlePglite(new PGlite(), { schema });
    await migratePglite(pgliteDb, { migrationsFolder });
    // Same query API; only the driver behind it differs.
    db = pgliteDb as unknown as typeof AppDb;
  }
  mock.module("@/lib/db", () => ({ db, schema }));
  return db;
}
