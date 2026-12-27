import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEV_LOCAL_AUTH_EMAIL,
  DEV_LOCAL_AUTH_PROVIDER_ID,
} from "../../../apps/web/src/lib/auth/dev-local-auth.ts";
import {
  BANK_ISSUERS,
  CARD_NETWORKS,
} from "../../../apps/web/src/lib/db/schema/credit-cards.ts";
import {
  DATABASE_URL,
  DEV_USER,
  FIXTURE_CARD,
  POSTGRES,
  PORT_RANGE,
  ROOT,
  appEnv,
  evidenceFile,
  insideDir,
  ownsProcess,
  parseArgs,
  readOnlyQuery,
  sameOrigin,
} from "./control.mjs";

const CONTROL = fileURLToPath(new URL("./control.mjs", import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

describe("parseArgs", () => {
  test("parses commands, arguments and flags", () => {
    expect(parseArgs([]).command).toBe("help");
    expect(parseArgs(["--help"]).command).toBe("help");
    expect(parseArgs(["click", "button", "Add card"])).toEqual({
      command: "click",
      args: ["button", "Add card"],
      flags: {},
    });
    expect(
      parseArgs([
        "screenshot",
        "--width",
        "375",
        "--full",
        "--name=cards",
        "--pr",
        "12",
      ]).flags,
    ).toEqual({
      width: 375,
      full: true,
      name: "cards",
      pr: "12",
    });
    expect(parseArgs(["up", "--dry-run"]).flags).toEqual({ "dry-run": true });
    expect(parseArgs(["open", "/dashboard?month=2026-12"]).args).toEqual([
      "/dashboard?month=2026-12",
    ]);
  });

  test("-- ends flags, so --help after it is a value", () => {
    expect(parseArgs(["fill", "Notes", "--", "--help"]).args).toEqual([
      "Notes",
      "--help",
    ]);
    expect(parseArgs(["fill", "--", "--width", "x"]).args).toEqual([
      "--width",
      "x",
    ]);
  });

  test.each([
    [["deploy"], /unknown command/],
    [["--width", "375"], /before the command/],
    [["open", "/x", "--full"], /does not take --full/],
    [["click", "button"], /takes 2 argument/],
    [["up", "extra"], /takes 0 argument/],
    [["up", "--dry-run=yes"], /takes no value/],
    [["open", "https://example.com"], /path on this origin/],
    [["open", "//evil.example/x"], /path on this origin/],
    [["open", "/\\evil.example"], /path on this origin/],
    [["open", "/\t/evil.example/x"], /path on this origin/],
    [["open", "/\n/evil.example/x"], /path on this origin/],
    [["login", "someone@example.com"], /not a local test user/],
    [["screenshot", "--width"], /needs a value/],
    [["screenshot", "--width", "--full"], /needs a value/],
    [["screenshot", "--width", "1024"], /375, 768 or 1280/],
    [["screenshot", "--name", "../x"], /--name/],
    [["screenshot", "--pr", "12abc"], /--pr/],
  ])("rejects %j", (argv, error) => {
    expect(() => parseArgs(argv)).toThrow(error);
  });
});

describe("sameOrigin", () => {
  const base = "http://localhost:3507";
  test.each([
    ["/dashboard", true],
    ["/dashboard/credit-cards?x=1", true],
    ["http://localhost:3507/login", true],
    ["//evil.example/x", false],
    ["/\\evil.example", false],
    ["http://localhost:35070/", false],
    ["http://localhost:350/", false],
    ["http://127.0.0.1:3507/", false],
    ["https://localhost:3507/", false],
    ["http://localhost:3507@evil.example/", false],
    ["javascript:alert(1)", false],
  ])("%s -> %p", (target, expected) => {
    expect(sameOrigin(target, base)).toBe(expected);
  });
});

describe("evidence paths", () => {
  const root = "/home/agent/kame-ops/state/evidence";
  const worktree = "/home/agent/worktrees/kame-finance";
  const base = { root, worktree, head: "abc123def456", width: 375 };

  test("files go under <repo>-<pr|local>/<head>", () => {
    expect(evidenceFile({ ...base, name: "dashboard" })).toBe(
      `${root}/kame-finance-local/abc123def456/dashboard-375.png`,
    );
    expect(evidenceFile({ ...base, pr: "40", name: "cards" })).toBe(
      `${root}/kame-finance-40/abc123def456/cards-375.png`,
    );
  });

  test("refuses paths that leave the evidence folder or land in the worktree", () => {
    expect(() => evidenceFile({ ...base, name: "../../x" })).toThrow(/outside/);
    expect(() =>
      evidenceFile({ ...base, root: `${worktree}/.local`, name: "x" }),
    ).toThrow(/inside the worktree/);
  });

  test("insideDir is not a string prefix check", () => {
    expect(insideDir("/a/b/c.png", "/a/b")).toBe(true);
    expect(insideDir("/a/b-other/c.png", "/a/b")).toBe(false);
    expect(insideDir("/a/b", "/a/b")).toBe(false);
    expect(insideDir("/a/c.png", "/a/b")).toBe(false);
  });
});

describe("ownsProcess", () => {
  const start = "Mon Dec 21 06:21:21 2026";
  const record = { pid: 4242, start, root: "/w/kame-finance" };
  const info = {
    start,
    cwd: "/w/kame-finance/apps/web",
    command: "node next dev",
  };

  test("needs the same pid start time and a cwd inside the worktree", () => {
    expect(ownsProcess(record, info)).toBe(true);
    expect(ownsProcess(record, { ...info, cwd: "/w/kame-finance" })).toBe(true);
    expect(
      ownsProcess(record, { ...info, start: "Mon Dec 21 07:00:00 2026" }),
    ).toBe(false);
    expect(ownsProcess(record, { ...info, start: "" })).toBe(false);
    expect(ownsProcess(record, { ...info, cwd: "/w/kame-finance-other" })).toBe(
      false,
    );
    expect(ownsProcess(record, { ...info, cwd: undefined })).toBe(false);
    expect(ownsProcess(null, info)).toBe(false);
    expect(ownsProcess({ ...record, pid: 0 }, info)).toBe(false);
  });

  test("checks the command marker when one was recorded", () => {
    const browser = {
      pid: 7,
      start,
      marker: "/w/.local/verify/chrome-profile",
    };
    expect(
      ownsProcess(browser, {
        start,
        command: "chrome --user-data-dir=/w/.local/verify/chrome-profile",
      }),
    ).toBe(true);
    expect(
      ownsProcess(browser, {
        start,
        command: "chrome --user-data-dir=/elsewhere",
      }),
    ).toBe(false);
  });
});

describe("appEnv", () => {
  const host = {
    PATH: "/usr/bin",
    HOME: "/home/agent",
    DATABASE_URL: "postgresql://u:p@db.example.supabase.co:5432/postgres",
    SUPABASE_URL: "https://example.supabase.co",
    GMAIL_TOKEN_JSON: "not-a-real-token",
    NODE_ENV: "production",
  };
  const env = appEnv(
    "http://localhost:3507",
    read("apps/web/.env.example"),
    host,
  );

  test("pins the local database and blanks every key in .env.example", () => {
    expect(env.DATABASE_URL).toBe(DATABASE_URL);
    expect(env.DIRECT_URL).toBe(DATABASE_URL);
    expect(new URL(env.DATABASE_URL).hostname).toBe("127.0.0.1");
    expect(env.SUPABASE_URL).toBe("");
    expect(env.SUPABASE_SERVICE_ROLE_KEY).toBe("");
    expect(env.ANTHROPIC_API_KEYS).toBe("");
    expect(env.GOOGLE_CLIENT_ID).toBe("");
    expect(env.TELEGRAM_BOT_TOKEN).toBe("");
    expect(env.AUTH_URL).toBe("http://localhost:3507");
    expect(env.AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(env.ENCRYPTION_KEY.length).toBeGreaterThanOrEqual(32);
  });

  test("passes only allowlisted host keys", () => {
    expect(env.PATH).toBe("/usr/bin");
    expect(env.HOME).toBe("/home/agent");
    expect(env.GMAIL_TOKEN_JSON).toBeUndefined();
    expect(env.NODE_ENV).toBeUndefined();
  });

  test("neither next nor bun loads .env files under it", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-env-"));
    try {
      fs.writeFileSync(
        path.join(dir, ".env.local"),
        "VERIFY_SENTINEL=leaked\n",
      );
      fs.writeFileSync(path.join(dir, ".env"), "VERIFY_SENTINEL=leaked\n");
      const withoutBunNodeShim = process.env.PATH.split(path.delimiter)
        .filter((dir) => !dir.includes("bun-node-"))
        .join(path.delimiter);
      const childEnv = {
        ...env,
        PATH: withoutBunNodeShim,
        NODE_PATH: path.join(ROOT, "node_modules"),
      };
      const print = "console.log(String(process.env.VERIFY_SENTINEL))";
      const next = spawnSync(
        "node",
        [
          "-e",
          `require("@next/env").loadEnvConfig(process.cwd(), true); ${print}`,
        ],
        { cwd: dir, env: childEnv, encoding: "utf8" },
      );
      expect(next.stdout.trim()).toBe("undefined");
      const bun = spawnSync("bun", ["--no-env-file", "-e", print], {
        cwd: dir,
        env: childEnv,
        encoding: "utf8",
      });
      expect(bun.stdout.trim()).toBe("undefined");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("readOnlyQuery", () => {
  test("wraps one query as a subselect with a row limit", () => {
    expect(readOnlyQuery("select id from users;")).toBe(
      "select * from (select id from users) as result limit 50",
    );
    expect(readOnlyQuery("commit; delete from users")).toBe(
      "select * from (commit; delete from users) as result limit 50",
    );
    expect(() => readOnlyQuery("  ;  ")).toThrow(/one SQL query/);
  });
});

describe("constants match their sources", () => {
  test("Postgres container, port and credentials match docker-compose.yml", () => {
    const compose = read("docker-compose.yml");
    expect(compose).toContain(`container_name: ${POSTGRES.container}`);
    expect(compose).toMatch(new RegExp(`^  ${POSTGRES.service}:$`, "m"));
    expect(compose).toContain(`"${POSTGRES.port}:5432"`);
    expect(compose).toContain(`POSTGRES_USER: ${POSTGRES.user}`);
    expect(compose).toContain(`POSTGRES_PASSWORD: ${POSTGRES.password}`);
  });

  test("dev user matches the app's local auth provider", () => {
    expect(DEV_USER.email).toBe(DEV_LOCAL_AUTH_EMAIL);
    expect(DEV_USER.provider).toBe(DEV_LOCAL_AUTH_PROVIDER_ID);
  });

  test("fixture card uses a real issuer and network", () => {
    expect(BANK_ISSUERS).toContain(FIXTURE_CARD.issuer);
    expect(CARD_NETWORKS).toContain(FIXTURE_CARD.cardNetwork);
  });

  test("port range matches the worktree UI script", () => {
    const script = read("scripts/dev/ui-web-worktree.sh");
    expect(script).toContain(`PORT=${PORT_RANGE[0]}`);
    expect(script).toContain(`PORT >= ${PORT_RANGE[1] + 1}`);
  });
});

describe("CLI", () => {
  const run = (...argv) =>
    spawnSync(process.execPath, [CONTROL, ...argv], { encoding: "utf8" });

  test("--help exits 0 and a bad command exits 1 with JSON", () => {
    const help = run("--help");
    expect(help.status).toBe(0);
    expect(help.stdout).toContain(
      "Usage: node .agents/skills/verify-kame-finance/control.mjs",
    );
    const bad = run("deploy");
    expect(bad.status).toBe(1);
    expect(JSON.parse(bad.stdout)).toMatchObject({ ok: false });
  });
});
