import { beforeAll, describe, expect, spyOn, test } from "bun:test";
import { and, eq } from "drizzle-orm";
import { existsSync } from "node:fs";

import {
  agentSoaIngests,
  creditCards,
  dueEntries,
  integrations,
  soaPeriods,
  soaStatements,
  soaTransactions,
} from "@/lib/db/schema";
import { encryptSecret } from "@/lib/utils/encryption";
import { SECRETS, seedFinanceUser } from "@/test/seed-finance";
import { statementPdf } from "@/test/statement-pdf";
import { setUpTestDatabase } from "@/test/test-db";

const db = await setUpTestDatabase();
const { handleAgentRequest } = await import("./handle");
const { agentTokenService } =
  await import("@/server/services/agent-token.service");
const { dueEntryUpsertService } =
  await import("@/server/services/due-entry-upsert.service");
const { gmailService } = await import("@/server/services/gmail.service");
const { googleCalendarService } =
  await import("@/server/services/google-calendar.service");
const { soaAiExtractService } =
  await import("@/server/services/soa-ai-extract.service");
const { storageService } = await import("@/server/services/storage.service");
const nativeAssets = await import("@/server/lib/native-assets");

type Seed = Awaited<ReturnType<typeof seedFinanceUser>>;
const run = crypto.randomUUID().slice(0, 8);
let users = 0;
let april: Buffer;

/** A fresh user, so every test counts its own rows. */
async function newUser(access: "read" | "read_write" = "read_write") {
  const seed = await seedFinanceUser(
    db,
    `ingest-${run}-${users++}@example.test`,
  );
  const { token } = await agentTokenService.create(seed.userId, {
    name: "Test agent",
    access,
    expiresInDays: 30,
  });
  return { ...seed, token };
}

type Fields = Record<string, string | undefined>;

async function ingest(token: string, file: Buffer, fields: Fields = {}) {
  const form = new FormData();
  form.set("file", new File([new Uint8Array(file)], "soa.pdf"));
  const all: Fields = {
    gmail_message_id: "msg-1",
    attachment_name: "april.pdf",
    email_subject: "BPI Credit Card Electronic Statement Apr 2026",
    issuer: "bpi",
    month: "4",
    year: "2026",
    ...fields,
  };
  for (const [name, value] of Object.entries(all)) {
    if (value !== undefined) form.set(name, value);
  }
  const response = await handleAgentRequest(
    new Request("http://localhost:3005/api/agent/soa/ingest", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    }),
  );
  return { http: response.status, body: await response.json() };
}

async function searches(token: string, query: string) {
  const response = await handleAgentRequest(
    new Request(`http://localhost:3005/api/agent/soa/searches?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  );
  return { http: response.status, body: await response.json() };
}

function aprilStatements({ userId }: Seed) {
  return db.query.soaStatements.findMany({
    where: and(
      eq(soaStatements.userId, userId),
      eq(soaStatements.statementMonth, 4),
    ),
    with: { transactions: true },
  });
}

/** Everything an ingest could touch for one user. */
async function snapshot({ userId }: Seed) {
  return {
    cards: await db.query.creditCards.findMany({
      where: eq(creditCards.userId, userId),
    }),
    statements: await db.query.soaStatements.findMany({
      where: eq(soaStatements.userId, userId),
      with: { transactions: true },
    }),
    periods: await db.query.soaPeriods.findMany({
      where: eq(soaPeriods.userId, userId),
    }),
    dues: await db.query.dueEntries.findMany({
      where: eq(dueEntries.userId, userId),
    }),
    ingests: await db.query.agentSoaIngests.findMany({
      where: eq(agentSoaIngests.userId, userId),
    }),
  };
}

beforeAll(async () => {
  april = await statementPdf({ last4: "1234", password: SECRETS.pdfPassword });
});

describe("statement ingest", () => {
  test("a locked PDF is read, saved and gets a due date", async () => {
    const user = await newUser();
    const { http, body } = await ingest(user.token, april);
    expect(http).toBe(200);
    const [saved] = await aprilStatements(user);
    const [period] = await db.query.soaPeriods.findMany({
      where: and(
        eq(soaPeriods.userId, user.userId),
        eq(soaPeriods.fromMonth, 4),
      ),
    });
    expect(body).toEqual({
      status: "saved",
      statement: {
        id: saved!.id,
        period_id: period!.id,
        card_id: user.cardId,
        issuer: "bpi",
        card_label: "Everyday •••• 1234",
        last4: "1234",
        month: "2026-04",
        statement_date: "2026-04-05",
        due_date: "2026-04-25",
        minimum_due: 422.53,
        total_due: 8450.5,
        unavailable: false,
        transaction_count: 3,
        url: `http://localhost:3005/dashboard/soa/${period!.id}/${saved!.id}`,
      },
    });
    expect(saved!.sourceMessageId).toBe("msg-1");
    const dues = await db.query.dueEntries.findMany({
      where: and(
        eq(dueEntries.userId, user.userId),
        eq(dueEntries.dueDateYmd, "2026-04-25"),
      ),
    });
    expect(dues.map((due) => due.totalDue)).toEqual(["8,450.50"]);
  });

  test("the same mail twice is one statement, and a category set by hand stays", async () => {
    const user = await newUser();
    const first = await ingest(user.token, april);
    const [saved] = await aprilStatements(user);
    await db
      .update(soaTransactions)
      .set({ categorySlug: "groceries", categorySource: "manual" })
      .where(eq(soaTransactions.id, saved!.transactions[0]!.id));
    const before = await snapshot(user);

    const second = await ingest(user.token, april);
    expect(second.body).toEqual({
      status: "duplicate",
      statement: first.body.statement,
    });
    expect(await snapshot(user)).toEqual(before);
  });

  test("the same mail sent five times at once is saved once", async () => {
    const user = await newUser();
    const upsert = spyOn(dueEntryUpsertService, "upsertFromSoaRows");
    const answers = await Promise.all(
      Array.from({ length: 5 }, () => ingest(user.token, april)),
    );
    expect(answers.map(({ body }) => body.status).sort()).toEqual([
      "duplicate",
      "duplicate",
      "duplicate",
      "duplicate",
      "saved",
    ]);
    expect(upsert).toHaveBeenCalledTimes(1);
    upsert.mockRestore();
    const statements = await aprilStatements(user);
    expect(statements).toHaveLength(1);
    expect(statements[0]!.transactions).toHaveLength(3);
  });

  test("another mail for a month that has its statement changes nothing", async () => {
    const user = await newUser();
    await ingest(user.token, april);
    const [saved] = await aprilStatements(user);
    const other = await statementPdf({ last4: "1234", total: "1.00" });
    const { body } = await ingest(user.token, other, {
      gmail_message_id: "msg-2",
    });
    expect(body.status).toBe("duplicate");
    expect(body.statement.id).toBe(saved!.id);
    expect((await aprilStatements(user))[0]!.totalDue).toBe("8,450.50");
  });

  test("a mail the app's own run already saved keeps its categories", async () => {
    const user = await newUser();
    await ingest(user.token, april);
    // The Gmail run saves under the same message id and leaves no ingest row.
    await db
      .delete(agentSoaIngests)
      .where(eq(agentSoaIngests.userId, user.userId));
    const [saved] = await aprilStatements(user);
    await db
      .update(soaTransactions)
      .set({ categorySlug: "groceries", categorySource: "manual" })
      .where(eq(soaTransactions.id, saved!.transactions[0]!.id));
    const before = await snapshot(user);

    expect((await ingest(user.token, april)).body.status).toBe("duplicate");
    const { ingests, ...after } = await snapshot(user);
    expect(ingests).toHaveLength(1);
    expect({ ...after, ingests: before.ingests }).toEqual(before);
  });

  test("two mails for one card and month at once save one statement", async () => {
    const user = await newUser();
    const other = await statementPdf({ last4: "1234", total: "1.00" });
    const upsert = spyOn(dueEntryUpsertService, "upsertFromSoaRows");
    const answers = await Promise.all([
      ingest(user.token, april),
      ingest(user.token, other, { gmail_message_id: "msg-2" }),
    ]);
    expect(upsert).toHaveBeenCalledTimes(1);
    upsert.mockRestore();
    expect(answers.map(({ body }) => body.status).sort()).toEqual([
      "duplicate",
      "saved",
    ]);
    const statements = await aprilStatements(user);
    expect(statements).toHaveLength(1);
    expect(statements[0]!.transactions).toHaveLength(3);
  });

  test("a card the user does not have needs confirmation and changes nothing", async () => {
    const user = await newUser();
    const before = await snapshot(user);
    const store = spyOn(storageService, "uploadPrivate");
    const { http, body } = await ingest(
      user.token,
      await statementPdf({ last4: "9876" }),
    );
    expect(http).toBe(200);
    expect(body).toMatchObject({
      status: "needs_confirmation",
      reason: "unknown_card",
      statement: null,
    });
    expect(store).not.toHaveBeenCalled();
    store.mockRestore();
    expect(await snapshot(user)).toEqual(before);
  });

  test("a file that names no card is not given to the only card at that bank", async () => {
    const user = await newUser();
    const before = await snapshot(user);
    const { body } = await ingest(user.token, await statementPdf({}));
    expect(body.reason).toBe("unknown_card");
    expect(await snapshot(user)).toEqual(before);

    const named = await ingest(user.token, await statementPdf({}), {
      email_subject: "Your Credit Card ending in 1234 e-Statement",
    });
    expect(named.body.status).toBe("saved");
  });

  test("a password names the card only when one card uses it", async () => {
    const user = await newUser();
    const file = await statementPdf({ password: SECRETS.pdfPassword });
    const [other] = await db
      .insert(creditCards)
      .values({
        userId: user.userId,
        issuer: "bpi",
        last4: "7777",
        pdfPasswordEncrypted: encryptSecret(SECRETS.pdfPassword),
      })
      .returning();
    const shared = await ingest(user.token, file);
    expect(shared.body.reason).toBe("unknown_card");

    await db.delete(creditCards).where(eq(creditCards.id, other!.id));
    const own = await ingest(user.token, file);
    expect(own.body.statement.last4).toBe("1234");
  });

  test("AI names the card only when the file or the subject has its digits", async () => {
    const user = await newUser();
    const file = await statementPdf({});
    const answer = {
      issuerId: "bpi" as const,
      cardLast4: "1234",
      statementDate: null,
      dueDate: null,
      minimumDue: null,
      totalDue: null,
      transactions: [],
    };
    const text = spyOn(
      soaAiExtractService,
      "extractFromText",
    ).mockResolvedValue(answer);
    const image = spyOn(
      soaAiExtractService,
      "extractFromImage",
    ).mockResolvedValue(answer);
    try {
      const before = await snapshot(user);
      for (const email_subject of [
        "BPI Credit Card Electronic Statement Apr 2026",
        "BPI statement 12345",
        "BPI statement 1234.50",
      ]) {
        const guess = await ingest(user.token, file, { email_subject });
        expect(guess.body.reason).toBe("unknown_card");
      }
      expect(text).toHaveBeenCalled();
      expect(await snapshot(user)).toEqual(before);

      const named = await ingest(user.token, file, {
        email_subject: "BPI statement 1234",
      });
      expect(named.body.statement.last4).toBe("1234");
    } finally {
      text.mockRestore();
      image.mockRestore();
    }
  });

  test("a paused or deleted card is not switched back on", async () => {
    for (const patch of [{ isActive: false }, { deletedAt: new Date() }]) {
      const user = await newUser();
      await db
        .update(creditCards)
        .set(patch)
        .where(eq(creditCards.id, user.cardId));
      const before = await snapshot(user);
      const { body } = await ingest(user.token, april);
      expect(body.reason).toBe("unknown_card");
      expect(await snapshot(user)).toEqual(before);
    }
  });

  test("the wrong bank or the wrong month needs confirmation", async () => {
    const user = await newUser();
    await db.insert(creditCards).values({
      userId: user.userId,
      issuer: "rcbc",
      last4: "5555",
      pdfPasswordEncrypted: encryptSecret("other"),
    });
    const before = await snapshot(user);
    const bank = await ingest(
      user.token,
      await statementPdf({ last4: "1234" }),
      { issuer: "rcbc" },
    );
    expect(bank.body.reason).toBe("unknown_card");
    for (const wrong of ["3", "5", "9"]) {
      const month = await ingest(user.token, april, { month: wrong });
      expect(month.body.reason).toBe("month_mismatch");
    }
    expect(await snapshot(user)).toEqual(before);
  });

  test("a statement dated at the end of a month can arrive in the next", async () => {
    const user = await newUser();
    const late = await statementPdf({
      last4: "1234",
      statementDate: "APRIL 28, 2026",
      dueDate: "MAY 18, 2026",
    });
    const { body } = await ingest(user.token, late, { month: "5" });
    expect(body.status).toBe("saved");
    expect(body.statement.month).toBe("2026-05");
  });

  test("a statement without a readable due date needs confirmation", async () => {
    const user = await newUser();
    const before = await snapshot(user);
    const { body } = await ingest(
      user.token,
      await statementPdf({ last4: "1234", dueDate: "", total: "" }),
    );
    expect(body).toMatchObject({
      status: "needs_confirmation",
      reason: "missing_amounts",
    });
    expect(await snapshot(user)).toEqual(before);
  });

  test("a file that cannot be read is an error, not a crash, and can be sent again", async () => {
    const user = await newUser();
    const before = await snapshot(user);
    const wrongPassword = await statementPdf({
      last4: "1234",
      password: "some-other-password",
    });
    const files: [Buffer, string][] = [
      [wrongPassword, "unreadable"],
      [Buffer.from("%PDF-1.7 broken"), "unreadable"],
      [Buffer.from("<html>not a pdf</html>"), "not_a_pdf"],
      [Buffer.concat([april, Buffer.alloc(15 * 1024 * 1024)]), "too_large"],
    ];
    for (const [file, reason] of files) {
      const { http, body } = await ingest(user.token, file);
      expect({ http, status: body.status, reason: body.reason }).toEqual({
        http: 200,
        status: "error",
        reason,
      });
    }
    expect(await snapshot(user)).toEqual(before);
    expect((await ingest(user.token, april)).body.status).toBe("saved");
  });

  test("a save that fails halfway is finished by the next try", async () => {
    const user = await newUser();
    const upsert = spyOn(
      dueEntryUpsertService,
      "upsertFromSoaRows",
    ).mockRejectedValueOnce(new Error("database went away"));
    expect((await ingest(user.token, april)).http).toBe(500);
    upsert.mockRestore();

    const [half] = await aprilStatements(user);
    const store = spyOn(storageService, "uploadPrivate");
    expect((await ingest(user.token, april)).body.status).toBe("saved");
    expect(store).not.toHaveBeenCalled();
    store.mockRestore();
    expect(await aprilStatements(user)).toEqual([half!]);
    const dues = await db.query.dueEntries.findMany({
      where: and(
        eq(dueEntries.userId, user.userId),
        eq(dueEntries.dueDateYmd, "2026-04-25"),
      ),
    });
    expect(dues).toHaveLength(1);
  });

  test("a statement left without its lines is saved again, and its old file goes", async () => {
    const user = await newUser();
    await ingest(user.token, april);
    const [half] = await aprilStatements(user);
    await db
      .delete(soaTransactions)
      .where(eq(soaTransactions.soaStatementId, half!.id));
    await db
      .delete(agentSoaIngests)
      .where(eq(agentSoaIngests.userId, user.userId));

    expect((await ingest(user.token, april)).body.status).toBe("saved");
    const [whole] = await aprilStatements(user);
    expect(whole!.id).toBe(half!.id);
    expect(whole!.transactions).toHaveLength(3);
    const isStored = async (path: string | null) =>
      existsSync(await storageService.resolveLocalPath(path!).catch(() => ""));
    expect(await isStored(whole!.pdfStoragePath)).toBe(true);
    expect(await isStored(half!.pdfStoragePath)).toBe(false);
  });

  test("a body over the limit is refused before it is read", async () => {
    const user = await newUser();
    const request = new Request("http://localhost:3005/api/agent/soa/ingest", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user.token}`,
        "Content-Length": String(17 * 1024 * 1024),
      },
      body: new FormData(),
    });
    const response = await handleAgentRequest(request);
    expect(response.status).toBe(413);
    expect(request.bodyUsed).toBe(false);
  });

  test("a claim left by a request that died is taken over", async () => {
    const user = await newUser();
    await ingest(user.token, april);
    await db.delete(soaStatements).where(eq(soaStatements.userId, user.userId));
    await db
      .update(agentSoaIngests)
      .set({ savedAt: null, claimedAt: new Date(Date.now() - 7 * 60_000) })
      .where(eq(agentSoaIngests.userId, user.userId));
    expect((await ingest(user.token, april)).body.status).toBe("saved");
  });

  test("a deleted statement can be sent again", async () => {
    const user = await newUser();
    await ingest(user.token, april);
    await db.delete(soaStatements).where(eq(soaStatements.userId, user.userId));
    expect((await ingest(user.token, april)).body.status).toBe("saved");
  });

  test("works when the Google sign-in has expired", async () => {
    const user = await newUser();
    await db.insert(integrations).values({
      userId: user.userId,
      provider: "google_calendar",
      configEncrypted: encryptSecret(JSON.stringify({ calendarId: "primary" })),
    });
    const google = spyOn(gmailService, "applyTokensToEnv").mockRejectedValue(
      new Error("invalid_grant"),
    );
    const calendar = spyOn(googleCalendarService, "reconcileDueEvents");
    const { body } = await ingest(user.token, april);
    expect(body.status).toBe("saved");
    expect(google).toHaveBeenCalled();
    expect(await calendar.mock.results[0]!.value).toMatchObject({
      error: expect.any(String),
    });
    google.mockRestore();
    calendar.mockRestore();
  });

  test("two users can send the same file and neither sees the other's", async () => {
    const [mine, theirs] = [await newUser(), await newUser()];
    const a = await ingest(mine.token, april);
    const b = await ingest(theirs.token, april);
    expect([a.body.status, b.body.status]).toEqual(["saved", "saved"]);
    expect(a.body.statement.id).not.toBe(b.body.statement.id);
    expect(b.body.statement.card_id).toBe(theirs.cardId);
  });

  test("logs hold no password, subject or statement text", async () => {
    const user = await newUser();
    const lines: unknown[] = [];
    const spies = (["log", "info", "warn", "error"] as const).map((level) =>
      spyOn(console, level).mockImplementation((...args) => {
        lines.push(...args.map(String));
      }),
    );
    await ingest(user.token, april, { email_subject: "Private subject line" });
    await ingest(user.token, Buffer.from("%PDF-1.7 broken"));
    for (const spy of spies) spy.mockRestore();
    expect(lines.join("\n")).not.toMatch(
      /synthetic-pdf-password|Private subject|TEST GROCERY|8,450/,
    );
  });

  test("a read token and bad fields are refused", async () => {
    const reader = await newUser("read");
    expect((await ingest(reader.token, april)).http).toBe(403);
    const user = await newUser();
    for (const fields of [
      { month: "13" },
      { issuer: "not-a-bank" },
      { gmail_message_id: undefined },
      { email_subject: "x".repeat(201) },
      { password: "extra" },
    ] satisfies Fields[]) {
      expect((await ingest(user.token, april, fields)).http).toBe(400);
    }
    expect(await aprilStatements(user)).toHaveLength(0);
  });

  test("the stored copy opens without a password", async () => {
    // The file the build copies into place. Tests also run before a build.
    const asset = spyOn(nativeAssets, "resolveNativeAsset").mockReturnValue(
      require.resolve("@neslinesli93/qpdf-wasm/dist/qpdf.wasm"),
    );
    const user = await newUser();
    await ingest(user.token, april);
    asset.mockRestore();
    const [saved] = await aprilStatements(user);
    const path = await storageService.resolveLocalPath(saved!.pdfStoragePath!);
    expect(existsSync(path)).toBe(true);
    const { tryUnlockAndExtractText } = await import("@/lib/soa/pdf");
    const opened = await tryUnlockAndExtractText(path, [
      { issuer: "bpi", last4: "1234", password: "" },
    ]);
    expect(opened.text).toContain("SYNTHETIC STATEMENT");
  });
});

describe("statement searches", () => {
  test("one search per bank setup, saved only when every card is", async () => {
    const user = await newUser();
    await db.insert(creditCards).values(
      [
        { issuer: "bpi" as const, last4: "7777" },
        { issuer: "bpi" as const, last4: "8888", isActive: false },
        { issuer: "bpi" as const, last4: "6666", gmailMonthOffset: -1 },
        { issuer: "maya" as const, last4: "4444" },
      ].map((card) => ({
        ...card,
        userId: user.userId,
        pdfPasswordEncrypted: encryptSecret("x"),
      })),
    );
    const { http, body } = await searches(user.token, "month=3&year=2026");
    expect(http).toBe(200);
    const bpi = body.searches.filter(
      (s: { issuer: string }) => s.issuer === "bpi",
    );
    expect(bpi.map((s: { last4s: string[] }) => [...s.last4s].sort())).toEqual([
      ["6666"],
      ["1234", "7777"],
    ]);
    expect(bpi[0].query).toContain('"Feb 2026"');
    expect(bpi[1]).toEqual({
      issuer: "bpi",
      bank_label: "BPI",
      query:
        '(subject:("BPI Credit Card Electronic Statement" OR "Electronic Statement of Account") ("Mar 2026" OR "March 2026")) after:2026/2/28 before:2026/4/1',
      already_saved: false,
      card_ids: expect.arrayContaining([user.cardId]),
      last4s: expect.arrayContaining(["1234", "7777"]),
    });
    const maya = body.searches.find(
      (s: { issuer: string }) => s.issuer === "maya",
    );
    expect(maya.subject_any).toHaveLength(2);
    expect(maya.subject_none).toEqual(["security deposit"]);

    await db
      .delete(creditCards)
      .where(
        and(eq(creditCards.userId, user.userId), eq(creditCards.last4, "7777")),
      );
    const after = await searches(user.token, "month=3&year=2026");
    expect(
      after.body.searches.find((s: { last4s: string[] }) =>
        s.last4s.includes("1234"),
      ).already_saved,
    ).toBe(true);
    expect((await searches(user.token, "month=3")).http).toBe(400);
  });
});
