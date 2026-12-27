import type { db as AppDb } from "@/lib/db";
import {
  accounts,
  automationJobs,
  automationRuns,
  creditCards,
  dueEntries,
  integrations,
  receipts,
  soaPeriods,
  soaStatements,
  soaTransactions,
  users,
} from "@/lib/db/schema";
import { encryptSecret } from "@/lib/utils/encryption";

/** Values that must never appear in anything a token can read. All synthetic. */
export const SECRETS = {
  fullPan: "4111 1111 1111 1234",
  fullPanDigits: "4111111111111234",
  pdfPassword: "synthetic-pdf-password",
  contactLine: "Synthetic hotline 8888-0000",
  botToken: "123456789:SYNTHETIC-bot-token-for-tests-only",
  slackWebhook: "https://hooks.slack.test/services/T000/B000/SYNTHETIC",
  refreshToken: "synthetic-google-refresh-token",
};

function ymd(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** One user with a card, a statement, dues, a receipt and secrets in every place they can sit. */
export async function seedFinanceUser(db: typeof AppDb, email: string) {
  const [user] = await db
    .insert(users)
    .values({ email, name: `Test ${email.split("@")[0]}` })
    .returning();
  const userId = user!.id;
  const [account] = await db
    .insert(accounts)
    .values({
      userId,
      type: "oauth",
      provider: "google",
      providerAccountId: `google-${email}`,
      refreshToken: SECRETS.refreshToken,
      accessToken: "synthetic-expired-access-token",
      expiresAt: new Date(Date.now() - 86_400_000),
      googleEmail: email,
      googleName: `Test ${email.split("@")[0]}`,
    })
    .returning();
  const [card] = await db
    .insert(creditCards)
    .values({
      userId,
      issuer: "bpi",
      last4: "1234",
      label: `Everyday ${SECRETS.fullPan}`,
      fullPan: SECRETS.fullPan,
      contactLine: SECRETS.contactLine,
      pdfPasswordEncrypted: encryptSecret(SECRETS.pdfPassword),
      googleAccountId: account!.id,
      statementDay: 5,
      dueDay: 25,
      notes: SECRETS.fullPan,
    })
    .returning();
  const [period] = await db
    .insert(soaPeriods)
    .values({
      userId,
      fromMonth: 3,
      fromYear: 2026,
      toMonth: 3,
      toYear: 2026,
      notifyTelegram: false,
    })
    .returning();
  const [statement] = await db
    .insert(soaStatements)
    .values({
      userId,
      creditCardId: card!.id,
      statementMonth: 3,
      statementYear: 2026,
      bankLabel: "BPI",
      issuerId: "bpi",
      cardLast4: "1234",
      sourceEmailSubject: `Statement for ${SECRETS.fullPan}`,
      minimumDue: "500.00",
      totalDue: "10,250.75",
      statementDate: "Mar 05, 2026",
      dueDate: "Mar 25, 2026",
      dueDateYmd: "2026-03-25",
      parseNotes: SECRETS.fullPan,
    })
    .returning();
  const [transaction] = await db
    .insert(soaTransactions)
    .values([
      {
        soaStatementId: statement!.id,
        date: "Mar 01",
        description: `GROCERY ${SECRETS.fullPanDigits}`,
        amount: "1,250.75",
      },
      {
        soaStatementId: statement!.id,
        date: "Mar 02",
        description: "PAYMENT THANK YOU",
        amount: "900.00 (CR)",
      },
    ])
    .returning();
  const dueValues = {
    userId,
    creditCardId: card!.id,
    issuerId: "bpi",
    cardLast4: "1234",
    bankLabel: "BPI",
    cardDisplayLabel: card!.label,
    fullPan: SECRETS.fullPan,
    contactLine: SECRETS.contactLine,
    minimumDue: "500.00",
    totalDue: "10,250.75",
  };
  const [overdue, upcoming, far] = await db
    .insert(dueEntries)
    .values([
      { ...dueValues, dueDate: "Mar 25, 2026", dueDateYmd: "2026-03-25" },
      { ...dueValues, dueDate: ymd(10), dueDateYmd: ymd(10) },
      { ...dueValues, dueDate: ymd(200), dueDateYmd: ymd(200) },
    ])
    .returning();
  await db.insert(receipts).values({
    userId,
    storagePath: `local:/tmp/${SECRETS.fullPanDigits}.png`,
    originalFileName: `${SECRETS.fullPanDigits}.png`,
    parsedCardLast4: "1234",
    parsedAmount: "500.00",
    aiSummary: `Paid ${SECRETS.fullPan}`,
    dueEntryId: overdue!.id,
  });
  await db.insert(integrations).values([
    {
      userId,
      provider: "telegram",
      configEncrypted: encryptSecret(
        JSON.stringify({ botToken: SECRETS.botToken, chatId: email }),
      ),
    },
    {
      userId,
      provider: "slack",
      configEncrypted: encryptSecret(
        JSON.stringify({ webhookUrl: SECRETS.slackWebhook }),
      ),
    },
  ]);
  const [job] = await db
    .insert(automationJobs)
    .values({
      userId,
      name: "Statement check",
      schedule: "daily@12:00",
      jobType: "run_soa_pipeline",
      config: { note: SECRETS.botToken },
    })
    .returning();
  await db.insert(automationRuns).values({
    jobId: job!.id,
    userId,
    status: "failed",
    startedAt: new Date(),
    errorMessage: `invalid_grant https://api.telegram.org/bot${SECRETS.botToken}`,
    resultSummary: JSON.stringify({
      ok: false,
      message: `Could not read ${SECRETS.fullPan}`,
    }),
  });

  return {
    userId,
    cardId: card!.id,
    periodId: period!.id,
    statementId: statement!.id,
    transactionId: transaction!.id,
    overdueId: overdue!.id,
    upcomingId: upcoming!.id,
    farId: far!.id,
    jobId: job!.id,
  };
}
