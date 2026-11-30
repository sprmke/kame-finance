import { describe, expect, test } from "bun:test";

import {
  DASHBOARD_NAV,
  DASHBOARD_NAV_GROUPS,
  ROUTES,
} from "./routes";

describe("dashboard routes and nav", () => {
  test("keeps the public and dashboard route surface used by the redesign", () => {
    expect(ROUTES.home).toBe("/");
    expect(ROUTES.login).toBe("/login");
    expect(ROUTES.dashboard.overview).toBe("/dashboard");
    expect(ROUTES.dashboard.creditCards).toBe("/dashboard/credit-cards");
    expect(ROUTES.dashboard.soa).toBe("/dashboard/soa");
    expect(ROUTES.dashboard.reminders).toBe("/dashboard/reminders");
    expect(ROUTES.dashboard.receipts).toBe("/dashboard/receipts");
    expect(ROUTES.dashboard.settings).toBe("/dashboard/settings");
    expect(ROUTES.dashboard.automations).toBe("/dashboard/automations");
  });

  test("builds nested SOA URLs", () => {
    expect(ROUTES.dashboard.soaPeriod("period-1")).toBe("/dashboard/soa/period-1");
    expect(ROUTES.dashboard.soaStatement("period-1", "stmt-2")).toBe(
      "/dashboard/soa/period-1/stmt-2",
    );
  });

  test("groups sidebar items into home, billing, and account", () => {
    expect(DASHBOARD_NAV_GROUPS.billing).toBe("Billing");
    expect(DASHBOARD_NAV.map((item) => item.title)).toEqual([
      "Overview",
      "Credit Cards",
      "SOA",
      "Reminders",
      "Receipts",
      "Settings",
    ]);
    expect(DASHBOARD_NAV.every((item) => item.group in DASHBOARD_NAV_GROUPS)).toBe(
      true,
    );
    expect(
      DASHBOARD_NAV.filter((item) => item.group === "billing").map(
        (item) => item.title,
      ),
    ).toEqual(["Credit Cards", "SOA", "Reminders", "Receipts"]);
  });
});
