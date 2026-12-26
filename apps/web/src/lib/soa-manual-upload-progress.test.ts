import { describe, expect, test } from "bun:test";

import {
  activeManualUploadStepIndexFromSteps,
  buildManualUploadPrepSteps,
  buildSoaManualUploadStepPlan,
  computeManualUploadPrepProgressPercent,
  computeSoaManualUploadProgressPercent,
  mapServerProgressToUploadPhase,
} from "@/lib/soa-manual-upload-progress";

describe("buildManualUploadPrepSteps", () => {
  test("keeps upload active until every file is stored", () => {
    const steps = buildManualUploadPrepSteps({ total: 2, uploaded: 1 });
    expect(steps[0]?.status).toBe("active");
    expect(steps[0]?.label).toBe("Uploading 2 statements");
    expect(steps[1]?.status).toBe("pending");
  });

  test("marks upload done after the last file is stored", () => {
    const steps = buildManualUploadPrepSteps({ total: 1, uploaded: 1 });
    expect(steps[0]?.status).toBe("done");
  });
});

describe("computeSoaManualUploadProgressPercent", () => {
  test("starts at zero and increases as steps finish", () => {
    const plan = buildSoaManualUploadStepPlan();
    expect(computeSoaManualUploadProgressPercent(plan)).toBe(0);

    const reading = plan.map((step) =>
      step.id === "upload"
        ? { ...step, status: "done" as const }
        : step.id === "read"
          ? { ...step, status: "active" as const }
          : step,
    );
    expect(computeSoaManualUploadProgressPercent(reading)).toBeGreaterThan(0);

    const done = plan.map((step) => ({ ...step, status: "done" as const }));
    expect(computeSoaManualUploadProgressPercent(done)).toBe(100);
  });
});

describe("mapServerProgressToUploadPhase", () => {
  test("never drops below the finished upload floor", () => {
    const floor = computeManualUploadPrepProgressPercent({
      total: 1,
      uploaded: 1,
    });
    expect(mapServerProgressToUploadPhase(0)).toBe(floor);
    expect(mapServerProgressToUploadPhase(100)).toBe(100);
  });
});

describe("activeManualUploadStepIndexFromSteps", () => {
  test("returns the last step when completed", () => {
    const plan = buildSoaManualUploadStepPlan();
    expect(activeManualUploadStepIndexFromSteps(plan, "completed")).toBe(
      plan.length - 1,
    );
  });

  test("returns the active step while running", () => {
    const plan = buildSoaManualUploadStepPlan().map((step) =>
      step.id === "analyze" ? { ...step, status: "active" as const } : step,
    );
    expect(activeManualUploadStepIndexFromSteps(plan, "running")).toBe(3);
  });
});
