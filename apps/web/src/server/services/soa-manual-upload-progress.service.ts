import "server-only";

import { and, eq, lt } from "drizzle-orm";

import { db } from "@/lib/db";
import { soaManualUploadProgress } from "@/lib/db/schema";
import {
  activeManualUploadStepIndexFromSteps,
  buildSoaManualUploadStepPlan,
  computeSoaManualUploadProgressPercent,
  type SoaManualUploadProgressSnapshot,
  type SoaManualUploadProgressStatus,
  type SoaManualUploadStepId,
  type SoaManualUploadStepSnapshot,
} from "@/lib/soa-manual-upload-progress";

const STALE_MS = 24 * 60 * 60 * 1000;

function cloneSteps(
  steps: SoaManualUploadStepSnapshot[],
): SoaManualUploadStepSnapshot[] {
  return steps.map((s) => ({ ...s }));
}

function setStepStatus(
  steps: SoaManualUploadStepSnapshot[],
  stepId: SoaManualUploadStepId,
  status: SoaManualUploadStepSnapshot["status"],
): void {
  for (const step of steps) {
    if (step.id === stepId) {
      step.status = status;
      return;
    }
  }
}

function markPreviousDone(
  steps: SoaManualUploadStepSnapshot[],
  stepId: SoaManualUploadStepId,
): void {
  let found = false;
  for (const step of steps) {
    if (step.id === stepId) {
      found = true;
      break;
    }
    step.status = "done";
  }
  if (!found) return;
  setStepStatus(steps, stepId, "active");
}

export class SoaManualUploadProgressReporter {
  private readonly processId: string;
  private readonly userId: string;
  private steps: SoaManualUploadStepSnapshot[];
  private status: SoaManualUploadProgressStatus = "running";
  private detail: string | null = null;
  private error: string | null = null;
  private itemIndex = 1;
  private itemTotal = 1;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;

  private constructor(
    processId: string,
    userId: string,
    steps: SoaManualUploadStepSnapshot[],
  ) {
    this.processId = processId;
    this.userId = userId;
    this.steps = steps;
  }

  static async start(
    userId: string,
    processId: string,
    input: { itemIndex?: number; itemTotal?: number; fileName?: string },
  ): Promise<SoaManualUploadProgressReporter> {
    const existing = await SoaManualUploadProgressReporter.resume(
      userId,
      processId,
    );
    if (existing) {
      existing.itemIndex = Math.max(1, input.itemIndex ?? existing.itemIndex);
      existing.itemTotal = Math.max(1, input.itemTotal ?? existing.itemTotal);
      existing.status = "running";
      existing.error = null;
      existing.steps = buildSoaManualUploadStepPlan();
      existing.detail = input.fileName ?? null;
      await existing.persist(true);
      await existing.activate("upload", input.fileName);
      await existing.completeStep("upload");
      return existing;
    }

    const staleBefore = new Date(Date.now() - STALE_MS);
    await db
      .delete(soaManualUploadProgress)
      .where(
        and(
          eq(soaManualUploadProgress.userId, userId),
          lt(soaManualUploadProgress.updatedAt, staleBefore),
        ),
      );

    const reporter = new SoaManualUploadProgressReporter(
      processId,
      userId,
      buildSoaManualUploadStepPlan(),
    );
    reporter.itemIndex = Math.max(1, input.itemIndex ?? 1);
    reporter.itemTotal = Math.max(1, input.itemTotal ?? 1);
    reporter.detail = input.fileName ?? null;
    await reporter.persist(true);
    await reporter.activate("upload", input.fileName);
    await reporter.completeStep("upload");
    return reporter;
  }

  static async resume(
    userId: string,
    processId: string,
  ): Promise<SoaManualUploadProgressReporter | null> {
    const row = await db.query.soaManualUploadProgress.findFirst({
      where: and(
        eq(soaManualUploadProgress.id, processId),
        eq(soaManualUploadProgress.userId, userId),
      ),
    });
    if (!row) return null;

    const reporter = new SoaManualUploadProgressReporter(
      processId,
      userId,
      row.steps,
    );
    reporter.status = row.status as SoaManualUploadProgressStatus;
    reporter.detail = row.detail;
    reporter.error = row.error;
    reporter.itemIndex = row.itemIndex;
    reporter.itemTotal = row.itemTotal;
    return reporter;
  }

  snapshot(): SoaManualUploadProgressSnapshot {
    return {
      processId: this.processId,
      status: this.status,
      progress: this.computeProgress(),
      steps: cloneSteps(this.steps),
      detail: this.detail,
      error: this.error,
      item: { index: this.itemIndex, total: this.itemTotal },
    };
  }

  async activate(stepId: SoaManualUploadStepId, detail?: string): Promise<void> {
    if (this.status !== "running") return;
    this.steps = cloneSteps(this.steps);
    markPreviousDone(this.steps, stepId);
    if (detail) this.detail = detail;
    this.dirty = true;
    await this.scheduleFlush();
  }

  async setDetail(detail: string): Promise<void> {
    if (this.status !== "running") return;
    this.detail = detail;
    this.dirty = true;
    await this.scheduleFlush();
  }

  async completeStep(stepId: SoaManualUploadStepId): Promise<void> {
    if (this.status !== "running") return;
    this.steps = cloneSteps(this.steps);
    setStepStatus(this.steps, stepId, "done");
    this.dirty = true;
    await this.scheduleFlush();
  }

  async waitForConfirm(detail = "Confirm statement month"): Promise<void> {
    if (this.status !== "running") return;
    this.detail = detail;
    this.dirty = true;
    await this.persist(true);
  }

  async complete(detail?: string): Promise<void> {
    this.status = "completed";
    this.steps = cloneSteps(this.steps).map((s) => ({ ...s, status: "done" }));
    this.detail = detail ?? null;
    this.error = null;
    this.dirty = true;
    await this.persist(true);
  }

  async fail(message: string): Promise<void> {
    this.status = "failed";
    this.error = message;
    this.dirty = true;
    await this.persist(true);
  }

  private computeProgress(): number {
    if (this.status === "completed") return 100;
    return computeSoaManualUploadProgressPercent(this.steps);
  }

  private scheduleFlush(): Promise<void> {
    if (this.flushTimer) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.flushTimer = setTimeout(() => {
        this.flushTimer = null;
        void this.persist(false).finally(resolve);
      }, 250);
    });
  }

  private async persist(force: boolean): Promise<void> {
    if (!force && !this.dirty) return;
    this.dirty = false;
    const progress = this.computeProgress();
    await db
      .insert(soaManualUploadProgress)
      .values({
        id: this.processId,
        userId: this.userId,
        status: this.status,
        progress,
        steps: this.steps,
        detail: this.detail,
        error: this.error,
        itemIndex: this.itemIndex,
        itemTotal: this.itemTotal,
      })
      .onConflictDoUpdate({
        target: soaManualUploadProgress.id,
        set: {
          status: this.status,
          progress,
          steps: this.steps,
          detail: this.detail,
          error: this.error,
          itemIndex: this.itemIndex,
          itemTotal: this.itemTotal,
          updatedAt: new Date(),
        },
      });
  }
}

export const soaManualUploadProgressService = {
  async fail(
    userId: string,
    processId: string,
    message: string,
  ): Promise<void> {
    const reporter = await SoaManualUploadProgressReporter.resume(
      userId,
      processId,
    );
    if (!reporter) return;
    await reporter.fail(message);
  },

  async getSnapshot(
    userId: string,
    processId: string,
  ): Promise<SoaManualUploadProgressSnapshot | null> {
    const row = await db.query.soaManualUploadProgress.findFirst({
      where: and(
        eq(soaManualUploadProgress.id, processId),
        eq(soaManualUploadProgress.userId, userId),
      ),
    });
    if (!row) return null;

    return {
      processId: row.id,
      status: row.status as SoaManualUploadProgressStatus,
      progress: row.status === "completed" ? 100 : row.progress,
      steps: row.steps,
      detail: row.detail,
      error: row.error,
      item: { index: row.itemIndex, total: row.itemTotal },
    };
  },

  activeStepIndex(snapshot: SoaManualUploadProgressSnapshot): number {
    return activeManualUploadStepIndexFromSteps(snapshot.steps, snapshot.status);
  },
};
