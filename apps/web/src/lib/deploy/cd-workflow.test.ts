import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

type Job = { environment?: string; needs?: string[]; if?: string };

const workflow = Bun.YAML.parse(
  readFileSync(
    new URL("../../../../../.github/workflows/cd.yml", import.meta.url),
    "utf8",
  ),
) as {
  concurrency: { group: string; "cancel-in-progress": boolean };
  jobs: Record<string, Job>;
};

describe("CD workflow", () => {
  test("queues runs per ref without cancelling the run in progress", () => {
    expect(workflow.concurrency).toEqual({
      group: "cd-${{ github.ref }}",
      "cancel-in-progress": false,
    });
  });

  test("gives production only to jobs that run when the ref is exactly main", () => {
    const production = Object.entries(workflow.jobs).filter(
      ([, job]) => job.environment,
    );

    expect(production.map(([name]) => name)).toEqual(["migrate", "deploy"]);
    for (const [, job] of production) {
      expect(job.needs).toContain("ref-gate");
      expect(job.if).toBe("needs.ref-gate.outputs.exact == 'true'");
    }
  });
});
