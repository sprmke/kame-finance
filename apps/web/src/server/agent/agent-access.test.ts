import { beforeAll, describe, expect, mock, test } from "bun:test";
import { and, desc, eq } from "drizzle-orm";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  agentTokens,
  agentWriteEvents,
  dueEntries,
  soaTransactions,
} from "@/lib/db/schema";
import { SECRETS, seedFinanceUser } from "@/test/seed-finance";
import { useTestDatabase } from "@/test/test-db";

const db = await useTestDatabase();
let requestHeaders = new Headers();
mock.module("next/headers", () => ({
  headers: async () => requestHeaders,
  cookies: async () => ({ get: () => undefined, getAll: () => [] }),
}));

const { handleAgentRequest } = await import("./handle");
const { AGENT_OPERATIONS } = await import("./registry");
const { agentTokenService, AGENT_REQUESTS_PER_MINUTE } =
  await import("@/server/services/agent-token.service");
const { appRouter } = await import("@/server/routers/_app");

type Seed = Awaited<ReturnType<typeof seedFinanceUser>>;
const run = crypto.randomUUID().slice(0, 8);
let mine: Seed;
let theirs: Seed;
let readToken: string;
let writeToken: string;

function call(
  path: string,
  init: { token?: string; method?: string; body?: unknown } = {},
) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);
  return handleAgentRequest(
    new Request(`http://localhost:3005/api/agent/${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    }),
  );
}

async function newToken(
  access: "read" | "read_write",
  userId = mine.userId,
): Promise<{ id: string; token: string }> {
  return agentTokenService.create(userId, {
    name: "Test agent",
    access,
    expiresInDays: 30,
  });
}

/** Valid input for each listed read, on the given user's records. */
function readUrl(id: string, seed: Seed): string {
  const query: Record<string, string> = {
    "cards.get": `id=${seed.cardId}`,
    "dues.list": "status=all",
    "overview.stats": "grain=month&year=2026&month=3",
    "statements.list": `periodId=${seed.periodId}`,
    "statements.get": `periodId=${seed.periodId}&statementId=${seed.statementId}`,
    "soa.searches": "month=3&year=2026",
    "automations.runs": `jobId=${seed.jobId}`,
  };
  const operation = AGENT_OPERATIONS.find((op) => op.id === id)!;
  return `${operation.path.replace("/api/agent/", "")}?${query[id] ?? ""}`;
}

beforeAll(async () => {
  mine = await seedFinanceUser(db, `mine-${run}@example.test`);
  theirs = await seedFinanceUser(db, `theirs-${run}@example.test`);
  readToken = (await newToken("read")).token;
  writeToken = (await newToken("read_write")).token;
});

describe("who gets in", () => {
  test("no token, a wrong token and a malformed header are 401", async () => {
    for (const token of [undefined, `kame_agt_${"A".repeat(43)}`, "nope"]) {
      const response = await call("summary", { token });
      expect(response.status).toBe(401);
      expect((await response.json()).code).toBe("unauthorized");
    }
  });

  test("an expired token is 401", async () => {
    const { id, token } = await newToken("read");
    expect((await call("manifest", { token })).status).toBe(200);
    await db
      .update(agentTokens)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(agentTokens.id, id));
    expect((await call("manifest", { token })).status).toBe(401);
  });

  test("a revoked token is 401", async () => {
    const { id, token } = await newToken("read");
    expect((await call("manifest", { token })).status).toBe(200);
    await agentTokenService.revoke(mine.userId, id);
    expect((await call("manifest", { token })).status).toBe(401);
  });

  test("a token over its limit is 429 and other tokens are not affected", async () => {
    const { id, token } = await newToken("read");
    await db
      .update(agentTokens)
      .set({
        windowStartedAt: new Date(),
        windowCount: AGENT_REQUESTS_PER_MINUTE - 1,
      })
      .where(eq(agentTokens.id, id));
    expect((await call("manifest", { token })).status).toBe(200);
    const limited = await call("manifest", { token });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("60");
    expect((await call("manifest", { token: readToken })).status).toBe(200);

    await db
      .update(agentTokens)
      .set({ windowStartedAt: new Date(Date.now() - 61_000) })
      .where(eq(agentTokens.id, id));
    expect((await call("manifest", { token })).status).toBe(200);
  });

  test("only the hash of a token is stored", async () => {
    const { id, token } = await newToken("read");
    const [row] = await db
      .select()
      .from(agentTokens)
      .where(eq(agentTokens.id, id));
    expect(JSON.stringify(row)).not.toContain(token);
    expect(row!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(token.startsWith(row!.tokenPrefix)).toBe(true);
    expect(row!.tokenPrefix.length).toBeLessThan(20);
    const listed = await agentTokenService.list(mine.userId);
    expect(JSON.stringify(listed)).not.toContain(row!.tokenHash);
  });
});

describe("what a token can reach", () => {
  test("a read token on a write is 403 and changes nothing", async () => {
    const response = await call("ops/dues.mark_paid", {
      token: readToken,
      body: { dueEntryId: mine.overdueId },
    });
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("read_only_token");
    const due = await db.query.dueEntries.findFirst({
      where: eq(dueEntries.id, mine.overdueId),
    });
    expect(due!.paidAt).toBeNull();
  });

  test("anything not in the registry is 403, also with a write token", async () => {
    const attempts: [string, string][] = [
      ["GET", "ops/creditCards.get"],
      ["GET", "ops/integrations.getFormConfigs"],
      ["POST", "ops/soa.clearHistory"],
      ["POST", "ops/agentTokens.create"],
      ["POST", "tokens"],
      ["DELETE", "ops/cards.list"],
      ["GET", "ops/dues.mark_paid"],
      ["GET", "ops/cards.list/"],
    ];
    for (const [method, path] of attempts) {
      const response = await call(path, { token: writeToken, method });
      expect([path, response.status]).toEqual([path, 403]);
    }
  });

  test("the manifest lists each operation with its input", async () => {
    const response = await call("manifest", { token: readToken });
    const body = await response.json();
    expect(body).toMatchObject({
      app: "kame-finance",
      version: 1,
      account: { id: mine.userId },
      scopes: ["read"],
    });
    expect(body.operations.map((op: { id: string }) => op.id)).toEqual(
      AGENT_OPERATIONS.map((op) => op.id),
    );
    expect(
      body.operations.find((op: { id: string }) => op.id === "dues.mark_paid"),
    ).toEqual({
      id: "dues.mark_paid",
      title: "Mark a due date as paid",
      method: "POST",
      path: "/api/agent/ops/dues.mark_paid",
      access: "write",
      risk: "high",
      input: {
        body: { dueEntryId: { type: "string", required: true } },
      },
    });
  });

  test("no listed operation touches tokens, secrets or bulk deletes", () => {
    const ids = AGENT_OPERATIONS.map((op) => op.id).join(" ");
    expect(ids).not.toMatch(/token|key|integration|google|clear|delete/i);
  });

  test("the token does not sign anyone in to tRPC", async () => {
    const { createTRPCContext } = await import("@/server/context");
    requestHeaders = new Headers({ Authorization: `Bearer ${writeToken}` });
    const caller = appRouter.createCaller(await createTRPCContext());
    for (const attempt of [
      () => caller.creditCards.list(),
      () => caller.agentTokens.list(),
      () => caller.agentTokens.create({ name: "x", access: "read_write" }),
      () => caller.agentTokens.revoke({ id: crypto.randomUUID() }),
    ]) {
      const error = await attempt().then(
        () => null,
        (e: unknown) => e,
      );
      expect(error).toMatchObject({ code: "UNAUTHORIZED" });
    }
  });

  test("only the agent door resolves a token", () => {
    const src = join(import.meta.dir, "../..");
    const users = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
      .filter((file) =>
        /agentTokenService\s*\.resolve|agentTokenFromHeader\(/.test(
          readFileSync(join(src, file), "utf8"),
        ),
      );
    expect(users.sort()).toEqual([
      "lib/agent-access/token.ts",
      "server/agent/handle.ts",
    ]);
  });
});

describe("reads", () => {
  test("no listed read returns a card number, password, contact line or integration secret", async () => {
    for (const operation of AGENT_OPERATIONS) {
      if (operation.access !== "read") continue;
      const response = await call(readUrl(operation.id, mine), {
        token: readToken,
      });
      const body = await response.text();
      expect([operation.id, response.status]).toEqual([operation.id, 200]);
      for (const [name, secret] of Object.entries(SECRETS)) {
        expect([operation.id, name, body.includes(secret)]).toEqual([
          operation.id,
          name,
          false,
        ]);
      }
    }
  });

  test("a card is exactly the allowed fields", async () => {
    const response = await call(readUrl("cards.get", mine), {
      token: readToken,
    });
    expect(await response.json()).toEqual({
      id: mine.cardId,
      issuer: "bpi",
      last4: "1234",
      label: "Everyday •••• 1234",
      statement_day: 5,
      due_day: 25,
      reminder_window_days: null,
      reminder_interval_minutes: 1440,
    });
  });

  test("another user's card, period and statement are not found", async () => {
    for (const path of [
      readUrl("cards.get", theirs),
      readUrl("statements.list", theirs),
      readUrl("statements.get", theirs),
      `ops/statements.get?periodId=${mine.periodId}&statementId=${theirs.statementId}`,
    ]) {
      const response = await call(path, { token: readToken });
      expect([path, response.status]).toEqual([path, 404]);
    }
    const runs = await call(readUrl("automations.runs", theirs), {
      token: readToken,
    });
    expect((await runs.json()).runs).toEqual([]);
  });

  test("the summary has near and overdue dues, and says when Google needs a sign-in", async () => {
    const response = await call("summary", { token: readToken });
    const body = await response.json();
    expect(body.currency).toBe("PHP");
    const ids = body.due.map((due: { id: string }) => due.id);
    expect(ids).toContain(mine.upcomingId);
    expect(ids).not.toContain(mine.farId);
    expect(ids[0]).toBe(mine.overdueId);
    expect(body.due[0]).toEqual({
      id: mine.overdueId,
      card_label: "Everyday •••• 1234",
      last4: "1234",
      due_date: "2026-03-25",
      minimum_due: 500,
      total_due: 10250.75,
      paid: false,
      url: expect.stringContaining("/dashboard/reminders"),
    });
    expect(body.google).toEqual({ connected: true, needs_reauth: true });
  });

  test("statement transactions carry signed amounts", async () => {
    const response = await call(readUrl("statements.get", mine), {
      token: readToken,
    });
    const body = await response.json();
    expect(body).toMatchObject({
      month: "2026-03",
      due_date: "2026-03-25",
      total_due: 10250.75,
      transaction_count: 2,
    });
    expect(
      body.transactions.map((t: { amount: number }) => t.amount).sort(),
    ).toEqual([-900, 1250.75]);
  });

  test("bad input is 400 and names the field", async () => {
    for (const path of [
      "ops/cards.get?id=nope",
      "ops/cards.get",
      "ops/dues.list?status=unpaid&stauts=all",
      "ops/automations.runs?limit=1000",
    ]) {
      const response = await call(path, { token: readToken });
      expect([path, response.status]).toEqual([path, 400]);
      expect((await response.json()).issues.length).toBeGreaterThan(0);
    }
  });
});

describe("writes", () => {
  const lastEvent = async (operation: string) => {
    const [event] = await db
      .select()
      .from(agentWriteEvents)
      .where(
        and(
          eq(agentWriteEvents.userId, mine.userId),
          eq(agentWriteEvents.operation, operation),
        ),
      )
      .orderBy(desc(agentWriteEvents.createdAt))
      .limit(1);
    return event;
  };

  test("mark paid works on my due entry with Google signed out, and is recorded", async () => {
    const response = await call("ops/dues.mark_paid", {
      token: writeToken,
      body: { dueEntryId: mine.overdueId },
    });
    expect(response.status).toBe(200);
    const due = await db.query.dueEntries.findFirst({
      where: eq(dueEntries.id, mine.overdueId),
    });
    expect(due!.paidAt).not.toBeNull();
    expect(await lastEvent("dues.mark_paid")).toMatchObject({
      path: "/api/agent/ops/dues.mark_paid",
      status: 200,
      userId: mine.userId,
    });
  });

  test("another user's due entry and transaction are not found, untouched, and recorded", async () => {
    for (const [path, body] of [
      ["ops/dues.mark_paid", { dueEntryId: theirs.overdueId }],
      ["ops/dues.mark_unpaid", { dueEntryId: theirs.overdueId }],
      [
        "ops/transactions.set_category",
        { transactionId: theirs.transactionId, categorySlug: "store_shopping" },
      ],
    ] as const) {
      const response = await call(path, { token: writeToken, body });
      expect([path, response.status]).toEqual([path, 404]);
      expect((await lastEvent(path.replace("ops/", "")))!.status).toBe(404);
    }
    const due = await db.query.dueEntries.findFirst({
      where: eq(dueEntries.id, theirs.overdueId),
    });
    expect(due!.paidAt).toBeNull();
  });

  test("a category change is saved as a manual choice", async () => {
    const response = await call("ops/transactions.set_category", {
      token: writeToken,
      body: {
        transactionId: mine.transactionId,
        categorySlug: "store_shopping",
        learn: false,
      },
    });
    expect(response.status).toBe(200);
    const row = await db.query.soaTransactions.findFirst({
      where: eq(soaTransactions.id, mine.transactionId),
    });
    expect(row).toMatchObject({
      categorySlug: "store_shopping",
      categorySource: "manual",
    });
  });
});

describe("token management", () => {
  test("a person cannot revoke another person's token", async () => {
    const { id, token } = await newToken("read", theirs.userId);
    const error = await agentTokenService.revoke(mine.userId, id).then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toMatchObject({ code: "NOT_FOUND" });
    expect((await call("manifest", { token })).status).toBe(200);
  });
});
