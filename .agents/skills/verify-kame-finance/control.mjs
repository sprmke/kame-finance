#!/usr/bin/env node
import { execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

const SELF = fileURLToPath(import.meta.url);
export const ROOT = path.resolve(path.dirname(SELF), "../../..");
const WEB = path.join(ROOT, "apps/web");
const NEXT_BIN = path.join(ROOT, "node_modules/next/dist/bin/next");
const DIR = path.join(ROOT, ".local/verify");
const STATE_FILE = path.join(DIR, "state.json");
const LOCK_FILE = path.join(DIR, "up.lock");
const ROOT_ID = createHash("sha1").update(ROOT).digest("hex").slice(0, 10);
const SOCKET = path.join(os.tmpdir(), `kame-finance-verify-${ROOT_ID}.sock`);
const PROFILE = path.join(DIR, "chrome-profile");
const LOG = path.join(DIR, "up.log");

export const POSTGRES = {
  container: "kame-finance-postgres",
  service: "postgres",
  port: 5434,
  user: "postgres",
  password: "postgres",
};
const DATABASE = `kame_finance_verify_${ROOT_ID}`;
const { user, password, port: PG_PORT } = POSTGRES;
export const DATABASE_URL = `postgresql://${user}:${password}@127.0.0.1:${PG_PORT}/${DATABASE}`;
const ADMIN_URL = `postgresql://${user}:${password}@127.0.0.1:${PG_PORT}/postgres`;

export const DEV_USER = {
  email: "dev@localhost",
  name: "Local dev",
  provider: "local-dev",
};
export const FIXTURE_CARD = {
  issuer: "bpi",
  last4: "4242",
  label: "Verify BPI",
  pdfPassword: "verify-local",
  dueDay: 15,
  statementDay: 20,
  cardNetwork: "visa",
};
export const PORT_RANGE = [3500, 3599];
const WIDTHS = { 375: 812, 768: 1024, 1280: 800 };
const EVIDENCE_ROOT = path.resolve(
  process.env.KAME_EVIDENCE_DIR ||
    path.join(
      os.homedir(),
      "Projects/personal-projects/kame-ops/state/evidence",
    ),
);
const UP_TIMEOUT_MS = 360_000;
const NAV_TIMEOUT_MS = 120_000;
const DRIVE_TIMEOUT_MS = 600_000;
const LATE_ERROR_GRACE_MS = 250;
const HOST_KEYS = [
  "PATH",
  "HOME",
  "USER",
  "LOGNAME",
  "SHELL",
  "TMPDIR",
  "LANG",
  "LC_ALL",
  "TZ",
  "TERM",
];
const HIDE_NEXT_DEV_BADGE = "nextjs-portal { display: none !important; }";

const HELP = `verify-kame-finance: drive this worktree's Kame Finance on local seeded data.
Each command prints one JSON object; "ok": false exits 1 with "error" and "hint".

Usage: node .agents/skills/verify-kame-finance/control.mjs <command> [args] [--flags]

  up [--dry-run]       recreate this worktree's database ${DATABASE}
                       in the local Docker Postgres (127.0.0.1:${PG_PORT}), migrate, seed
                       the dev user and card "${FIXTURE_CARD.label}", start next dev
                       on 127.0.0.1, ports ${PORT_RANGE[0]}-${PORT_RANGE[1]}. Takes 1 to 4 minutes.
  doctor               read-only: our processes, port, database, app reads it
  login local          sign in with "Continue locally" (${DEV_USER.email})
  open <path>          go to a path on this worktree's origin, e.g. open /dashboard
  snapshot             accessibility tree: roles and names for click and fill
  click <role> <name>  e.g. click button "Add card" (exact name, else unique substring)
  fill <label> <text>  e.g. fill "Last 4 digits" 4242 (label or placeholder)
  press <keys>         e.g. press Escape
  wait-settle          wait for requests and layout to settle
  console              console errors, page errors and failed requests since last read
  screenshot           PNG once the layout settles, saved outside the repo under
                       ${EVIDENCE_ROOT}/kame-finance-<pr|local>/<HEAD>/<name>-<width>.png
                       --name <slug>, --pr <number>, --full
  db <query>           one read-only query (a SELECT) on this worktree's database,
                       first 50 rows
  down                 stop only what this worktree's up started; keeps the
                       database and the evidence

Drive commands take --width 375|768|1280; it stays set for later commands.
Use -- to pass a value that starts with --, e.g. fill Notes -- --text.
`;

const ARITY = {
  up: [0, 0],
  doctor: [0, 0],
  login: [1, 1],
  open: [1, 1],
  snapshot: [0, 0],
  click: [2, 2],
  fill: [2, 2],
  press: [1, 1],
  "wait-settle": [0, 0],
  console: [0, 0],
  screenshot: [0, 0],
  db: [1, 1],
  down: [0, 0],
  __driver: [0, 0],
};
const WIDTH_FLAG = { width: "value" };
const FLAGS = {
  up: { "dry-run": "boolean" },
  login: WIDTH_FLAG,
  open: WIDTH_FLAG,
  snapshot: WIDTH_FLAG,
  click: WIDTH_FLAG,
  fill: WIDTH_FLAG,
  press: WIDTH_FLAG,
  "wait-settle": WIDTH_FLAG,
  screenshot: { ...WIDTH_FLAG, name: "value", pr: "value", full: "boolean" },
};

class CliError extends Error {
  constructor(message, hint) {
    super(message);
    this.hint = hint;
  }
}
const fail = (message, hint = "run control.mjs --help") => {
  throw new CliError(message, hint);
};

const errorResult = (error) => ({
  ok: false,
  error: stripVTControlCharacters(error.message ?? String(error)).slice(
    0,
    1500,
  ),
  hint: error.hint ?? "run control.mjs doctor",
});

export function parseArgs(argv) {
  let command;
  let ended = false;
  const args = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!ended && token === "--") {
      ended = true;
      continue;
    }
    if (!ended && (token === "--help" || token === "-h")) {
      return { command: "help", args: [], flags: {} };
    }
    if (!ended && token.startsWith("--")) {
      const [key, inline] = token.slice(2).split(/=(.*)/s);
      if (!command) fail(`--${key} comes before the command`);
      const kind = FLAGS[command]?.[key];
      if (!kind) fail(`${command} does not take --${key}`);
      if (kind === "boolean") {
        if (inline !== undefined) fail(`--${key} takes no value`);
        flags[key] = true;
        continue;
      }
      const value = inline ?? argv[i + 1];
      if (inline === undefined) i++;
      if (!value || (inline === undefined && value.startsWith("--"))) {
        fail(`--${key} needs a value`);
      }
      flags[key] = value;
      continue;
    }
    if (command === undefined) command = token;
    else args.push(token);
  }
  if (command === undefined || command === "help") {
    return { command: "help", args: [], flags: {} };
  }
  if (!ARITY[command]) fail(`unknown command "${command}"`);
  const [min, max] = ARITY[command];
  if (args.length < min || args.length > max) {
    const want = min === max ? min : `${min} to ${max}`;
    fail(`${command} takes ${want} argument(s), got ${args.length}`);
  }
  if (
    command === "open" &&
    !(args[0].startsWith("/") && sameOrigin(args[0], "http://localhost"))
  ) {
    fail(`open takes a path on this origin like /dashboard, got "${args[0]}"`);
  }
  if (command === "login" && args[0] !== "local") {
    fail(`"${args[0]}" is not a local test user`, "use: login local");
  }
  if ("width" in flags) {
    flags.width = Number(flags.width);
    if (!WIDTHS[flags.width]) fail("--width must be 375, 768 or 1280");
  }
  if ("name" in flags && !/^[a-z0-9][a-z0-9-]{0,63}$/.test(flags.name)) {
    fail("--name must be lowercase letters, digits and dashes");
  }
  if ("pr" in flags && !/^[1-9]\d{0,6}$/.test(flags.pr)) {
    fail("--pr must be a pull request number");
  }
  return { command, args, flags };
}

export function sameOrigin(target, base) {
  return new URL(target, base).origin === new URL(base).origin;
}

export function insideDir(file, dir) {
  const rel = path.relative(dir, file);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

export function evidenceFile({ root, worktree, pr, head, name, width }) {
  const dir = path.join(root, `kame-finance-${pr ?? "local"}`, head);
  const file = path.resolve(dir, `${name}-${width}.png`);
  if (!insideDir(file, dir)) fail(`${file} is outside ${dir}`);
  if (file === worktree || insideDir(file, worktree)) {
    fail(`${file} is inside the worktree`, "set KAME_EVIDENCE_DIR outside it");
  }
  return file;
}

export function ownsProcess(record, info) {
  if (!record?.pid || !info?.start || info.start !== record.start) return false;
  if (
    record.root &&
    !(info.cwd === record.root || insideDir(info.cwd ?? "", record.root))
  ) {
    return false;
  }
  if (record.marker && !info.command?.includes(record.marker)) return false;
  return true;
}

const sh = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { cwd: ROOT, stdio: "pipe", ...opts })
    .toString()
    .trim();

function probe(cmd, args) {
  try {
    return sh(cmd, args);
  } catch {
    return "";
  }
}

const processInfo = (pid) => ({
  start: probe("ps", ["-o", "lstart=", "-p", `${pid}`]),
  command: probe("ps", ["-ww", "-o", "command=", "-p", `${pid}`]),
  cwd: probe("lsof", ["-a", "-p", `${pid}`, "-d", "cwd", "-Fn"]).match(
    /^n(.*)$/m,
  )?.[1],
});
const owns = (record) => ownsProcess(record, processInfo(record?.pid));
const track = (pid, extra = {}) => ({
  pid,
  start: processInfo(pid).start,
  ...extra,
});
const listenerPids = (port) =>
  probe("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"])
    .split("\n")
    .filter(Boolean)
    .map(Number);
const pgidOf = (pid) => Number(probe("ps", ["-o", "pgid=", "-p", `${pid}`]));
const head = () => sh("git", ["rev-parse", "--short=12", "HEAD"]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

function signalGroup(pid, signal) {
  try {
    process.kill(-pid, signal);
  } catch (error) {
    if (error.code !== "ESRCH") throw error;
  }
}

async function waitFor(check, ms, every = 500) {
  for (const deadline = Date.now() + ms; Date.now() < deadline; ) {
    const value = await check();
    if (value) return value;
    await sleep(every);
  }
  return null;
}

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
};
const readState = () => readJson(STATE_FILE);
function writeState(state) {
  fs.writeFileSync(`${STATE_FILE}.tmp`, `${JSON.stringify(state, null, 2)}\n`);
  fs.renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
}

async function withSql(url, fn, options = {}) {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, {
    max: 1,
    connect_timeout: 5,
    onnotice: () => {},
    ...options,
  });
  try {
    return await fn(sql);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

function containerStatus() {
  const running = probe("docker", [
    "inspect",
    "-f",
    "{{.State.Running}}",
    POSTGRES.container,
  ]);
  const ports = probe("docker", ["port", POSTGRES.container, "5432/tcp"]);
  return {
    exists: Boolean(running),
    running: running === "true",
    mapped: ports.split("\n").some((line) => line.endsWith(`:${PG_PORT}`)),
  };
}

async function ensurePostgres(log) {
  const status = containerStatus();
  if (!status.exists) {
    log(`docker compose -p kame-finance up -d ${POSTGRES.service}`);
    sh("docker", [
      "compose",
      "-p",
      "kame-finance",
      "up",
      "-d",
      POSTGRES.service,
    ]);
  } else if (!status.running) {
    log(`docker start ${POSTGRES.container}`);
    sh("docker", ["start", POSTGRES.container]);
  }
  const ready = await waitFor(
    () =>
      probe("docker", [
        "exec",
        POSTGRES.container,
        "pg_isready",
        "-U",
        user,
      ]).includes("accepting"),
    60_000,
    1000,
  );
  if (!ready)
    fail(
      `${POSTGRES.container} is not accepting connections`,
      "docker logs it",
    );
  if (!containerStatus().mapped) {
    fail(
      `${POSTGRES.container} does not publish 5432 on ${PG_PORT}`,
      "check docker-compose.yml",
    );
  }
  return status.running ? "reused" : "started";
}

export function appEnv(origin, example, host = process.env) {
  const env = {};
  for (const key of HOST_KEYS)
    if (host[key] !== undefined) env[key] = host[key];
  for (const [, key] of example.matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm))
    env[key] = "";
  return Object.assign(env, {
    __NEXT_PROCESSED_ENV: "true",
    DATABASE_URL,
    DIRECT_URL: DATABASE_URL,
    AUTH_SECRET: randomBytes(32).toString("hex"),
    AUTH_URL: origin,
    NEXT_PUBLIC_APP_URL: origin,
    ENCRYPTION_KEY: randomBytes(32).toString("hex"),
    NEXT_TELEMETRY_DISABLED: "1",
  });
}

function stickyPort() {
  const gitDir = path.resolve(
    ROOT,
    sh("git", ["rev-parse", "--git-common-dir"]),
  );
  const env = {
    ...process.env,
    ORCA_WORKTREE_PATH: ROOT,
    ORCA_ROOT_PATH: path.dirname(gitDir),
  };
  delete env.LOCAL_DEV_PORT;
  return Number(
    sh("bash", ["scripts/dev/ui-web-worktree.sh", "--print-port"], { env }),
  );
}

function pickPort() {
  const [low, high] = PORT_RANGE;
  let port = Math.min(Math.max(stickyPort(), low), high);
  for (let i = 0; i <= high - low; i++) {
    if (!listenerPids(port).length) return port;
    port = port >= high ? low : port + 1;
  }
  fail(
    `every port ${low}-${high} is in use`,
    "stop an idle dev server you started",
  );
}

class Jar {
  cookies = new Map();
  take(res) {
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair.indexOf("=");
      this.cookies.set(pair.slice(0, at).trim(), pair.slice(at + 1));
    }
  }
  get header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

async function request(
  origin,
  pathname,
  { jar, method = "GET", body, type } = {},
) {
  const url = new URL(pathname, origin);
  const headers = { cookie: jar?.header ?? "" };
  if (type) headers["content-type"] = type;
  const res = await fetch(url, {
    method,
    body,
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(120_000),
  });
  jar?.take(res);
  const text = await res.text();
  const json = res.headers.get("content-type")?.includes("application/json")
    ? JSON.parse(text)
    : null;
  return { status: res.status, text, json };
}

async function signInOverHttp(origin) {
  const jar = new Jar();
  const csrf = await request(origin, "/api/auth/csrf", { jar });
  if (!csrf.json?.csrfToken)
    fail(`GET /api/auth/csrf -> ${csrf.status}`, `read ${LOG}`);
  const form = new URLSearchParams({
    csrfToken: csrf.json.csrfToken,
    callbackUrl: `${origin}/dashboard`,
  });
  await request(origin, `/api/auth/callback/${DEV_USER.provider}`, {
    jar,
    method: "POST",
    body: form.toString(),
    type: "application/x-www-form-urlencoded",
  });
  const session = await request(origin, "/api/auth/session", { jar });
  return { jar, userId: session.json?.user?.id ?? null };
}

async function trpc(origin, jar, procedure, input) {
  const res =
    input === undefined
      ? await request(origin, `/api/trpc/${procedure}`, { jar })
      : await request(origin, `/api/trpc/${procedure}`, {
          jar,
          method: "POST",
          body: JSON.stringify({ json: input }),
          type: "application/json",
        });
  const data = res.json?.result?.data?.json;
  if (res.status !== 200 || data === undefined) {
    fail(
      `${procedure} -> ${res.status}: ${res.text.slice(0, 300)}`,
      `read ${LOG}`,
    );
  }
  return data;
}

async function health(origin) {
  try {
    const res = await request(origin, "/api/health");
    return res.json ?? { ok: false, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

async function fixtureCheck(state) {
  const users = await withSql(
    DATABASE_URL,
    (sql) =>
      sql`select id from users where id = ${state.fixture.userId} and email = ${DEV_USER.email}`,
  );
  if (users.length !== 1) {
    fail(
      `${DEV_USER.email} from up is not in ${DATABASE}`,
      "run down, then up",
    );
  }
  const { jar, userId } = await signInOverHttp(state.origin);
  const cards = userId ? await trpc(state.origin, jar, "creditCards.list") : [];
  const rows = await withSql(
    DATABASE_URL,
    (sql) =>
      sql`select id from credit_cards where id = ${state.fixture.cardId} and user_id = ${state.fixture.userId}`,
  );
  return {
    session: userId === state.fixture.userId,
    listed: cards.some((card) => card.id === state.fixture.cardId),
    row: rows.length === 1,
  };
}

async function seed(origin) {
  const [devUser] = await withSql(
    DATABASE_URL,
    (sql) => sql`
      insert into users (email, name, email_verified)
      values (${DEV_USER.email}, ${DEV_USER.name}, now())
      returning id`,
  );
  const { jar, userId } = await signInOverHttp(origin);
  if (userId !== devUser.id) {
    fail(
      `the app signed in user ${userId ?? "none"}, not ${devUser.id} from ${DATABASE}`,
      "the server is not reading this worktree's database: run down",
    );
  }
  const card = await trpc(origin, jar, "creditCards.create", FIXTURE_CARD);
  return { userId, cardId: card.id, card: FIXTURE_CARD.label };
}

function readLock() {
  try {
    return fs.readFileSync(LOCK_FILE, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

function removeStaleLock(raw, mine) {
  const reaper = `${LOCK_FILE}.reap`;
  try {
    fs.linkSync(mine, reaper);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const age =
      Date.now() - fs.statSync(reaper, { throwIfNoEntry: false })?.mtimeMs;
    if (age > 30_000) fs.rmSync(reaper, { force: true });
    return;
  }
  try {
    if (readLock() === raw) fs.rmSync(LOCK_FILE, { force: true });
  } finally {
    fs.rmSync(reaper, { force: true });
  }
}

function claimLock() {
  fs.mkdirSync(DIR, { recursive: true });
  const mine = `${LOCK_FILE}.${process.pid}`;
  fs.writeFileSync(
    mine,
    JSON.stringify(track(process.pid, { marker: "control.mjs" })),
  );
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        fs.linkSync(mine, LOCK_FILE);
        return null;
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
      }
      const raw = readLock();
      if (raw === null) continue;
      const holder = JSON.parse(raw);
      if (owns(holder)) return holder;
      removeStaleLock(raw, mine);
    }
    fail("could not claim .local/verify/up.lock", "run up again");
  } finally {
    fs.rmSync(mine, { force: true });
  }
}

const summary = (state) => ({
  origin: state.origin,
  port: state.port,
  database: DATABASE,
  fixture: state.fixture,
  upHead: state.upHead,
  log: LOG,
});

async function ready(state) {
  if (!owns(state?.server) || !(await health(state.origin)).ok) return false;
  try {
    const check = await fixtureCheck(state);
    return check.session && check.listed && check.row;
  } catch {
    return false;
  }
}

async function up(_args, flags) {
  if (flags["dry-run"]) {
    return {
      ok: true,
      dryRun: true,
      would: [
        `ensure Docker container ${POSTGRES.container} on 127.0.0.1:${PG_PORT}`,
        `drop and recreate database ${DATABASE} (this worktree's only)`,
        "apply migrations with apps/web/scripts/migrate-deploy.ts",
        `start next dev on 127.0.0.1:${pickPort()} with local-only env`,
        `seed ${DEV_USER.email} and card "${FIXTURE_CARD.label}" through the app`,
      ],
    };
  }
  if (process.versions.bun) {
    fail(
      "up needs Node: under bun, next would load .env files",
      "run it with node, not bun",
    );
  }
  const holder = claimLock();
  if (holder) {
    await waitFor(
      () => !fs.existsSync(LOCK_FILE) || !owns(holder),
      UP_TIMEOUT_MS,
      2000,
    );
    const state = readState();
    if (await ready(state))
      return { ok: true, reused: true, waited: holder.pid, ...summary(state) };
    fail(
      `another up (pid ${holder.pid}) did not leave a usable app`,
      `read ${LOG}, run down, then up`,
    );
  }
  let state = readState();
  try {
    if (await ready(state))
      return { ok: true, reused: true, ...summary(state) };
    await stopRecorded(state);
    clearRunFiles();
    const out = fs.openSync(LOG, "w");
    const log = (line) => fs.writeSync(out, `[verify] ${line}\n`);
    const postgres = await ensurePostgres(log);
    log(`recreate database ${DATABASE}`);
    await withSql(ADMIN_URL, async (sql) => {
      await sql.unsafe(`drop database if exists "${DATABASE}" with (force)`);
      await sql.unsafe(`create database "${DATABASE}"`);
    });
    const port = pickPort();
    const origin = `http://localhost:${port}`;
    const env = appEnv(
      origin,
      fs.readFileSync(path.join(WEB, ".env.example"), "utf8"),
    );
    log("bun --no-env-file run scripts/migrate-deploy.ts");
    execFileSync("bun", ["--no-env-file", "run", "scripts/migrate-deploy.ts"], {
      cwd: WEB,
      env,
      stdio: ["ignore", out, out],
    });
    log(`next dev --turbopack -H 127.0.0.1 -p ${port}`);
    const child = spawn(
      process.execPath,
      [NEXT_BIN, "dev", "--turbopack", "-H", "127.0.0.1", "-p", `${port}`],
      { cwd: WEB, env, detached: true, stdio: ["ignore", out, out] },
    );
    child.unref();
    state = {
      server: track(child.pid, { root: ROOT }),
      port,
      origin,
      upHead: head(),
    };
    writeState(state);
    const healthy = await waitFor(
      async () => {
        if (!alive(child.pid)) fail("next dev exited", `read ${LOG}`);
        return (await health(origin)).ok;
      },
      UP_TIMEOUT_MS,
      1000,
    );
    if (!healthy)
      fail(`${origin}/api/health was not ok in time`, `read ${LOG}`);
    const login = await request(origin, "/login");
    if (!login.text.includes("Continue locally")) {
      fail("/login does not offer Continue locally", `read ${LOG}`);
    }
    state.fixture = await seed(origin);
    writeState(state);
    if (!(await ready(state)))
      fail("the app does not list the seeded card", `read ${LOG}`);
    return { ok: true, postgres, ...summary(state) };
  } catch (error) {
    await stopRecorded(state);
    clearRunFiles();
    throw error;
  } finally {
    fs.rmSync(LOCK_FILE, { force: true });
  }
}

async function stopRecorded(state) {
  const stopped = [];
  for (const name of ["driver", "browser", "server"]) {
    const record = state?.[name];
    if (!owns(record)) continue;
    signalGroup(record.pid, "SIGTERM");
    if (!(await waitFor(() => !alive(record.pid), 10_000)))
      signalGroup(record.pid, "SIGKILL");
    if (probe("pgrep", ["-g", `${record.pid}`]))
      signalGroup(record.pid, "SIGKILL");
    stopped.push({ name, pid: record.pid });
  }
  return stopped;
}

function clearRunFiles() {
  for (const file of [STATE_FILE, PROFILE, SOCKET]) {
    fs.rmSync(file, { recursive: true, force: true });
  }
}

async function down() {
  const holder = readJson(LOCK_FILE);
  if (owns(holder)) {
    fail(
      `up (pid ${holder.pid}) is still running`,
      "wait for it to finish, then run down",
    );
  }
  const stopped = await stopRecorded(readState());
  clearRunFiles();
  fs.rmSync(LOCK_FILE, { force: true });
  return { ok: true, stopped, kept: [`database ${DATABASE}`, EVIDENCE_ROOT] };
}

async function doctor() {
  const state = readState();
  if (!state?.origin) fail("nothing running for this worktree", "run up");
  const listeners = listenerPids(state.port);
  const pg = containerStatus();
  const status = await health(state.origin);
  let fixture = { session: false, listed: false, row: false };
  let fixtureError = null;
  try {
    fixture = await fixtureCheck(state);
  } catch (error) {
    fixtureError = error.message;
  }
  const current = head();
  const checks = [
    [
      "server process",
      owns(state.server),
      `pid ${state.server.pid}, started by up in this worktree`,
    ],
    [
      "port owner",
      listeners.length > 0 &&
        listeners.every((pid) => pgidOf(pid) === state.server.pid),
      `${state.port}: listeners ${listeners.join(", ") || "none"}, process group ${state.server.pid}`,
    ],
    [
      "local postgres",
      pg.running && pg.mapped,
      `${POSTGRES.container} on 127.0.0.1:${PG_PORT}`,
    ],
    [
      "app answers",
      status.ok === true,
      `GET /api/health: db ${status.db ?? "unknown"}, ${status.migrations?.pending ?? "?"} pending migrations`,
    ],
    [
      "reads this worktree's database",
      fixture.session && fixture.row,
      fixtureError ??
        `local sign-in returns user ${state.fixture?.userId} seeded into ${DATABASE}`,
    ],
    [
      "seed card",
      fixture.listed,
      `creditCards.list has "${FIXTURE_CARD.label}"`,
    ],
    [
      "browser",
      !state.browser || (owns(state.browser) && owns(state.driver)),
      state.browser
        ? `pid ${state.browser.pid}, driver ${state.driver?.pid}`
        : "not started yet",
    ],
  ].map(([name, ok, detail]) => ({ name, ok, detail }));
  return {
    ok: checks.every((c) => c.ok),
    origin: state.origin,
    database: DATABASE,
    upHead: state.upHead,
    head: current,
    note:
      current === state.upHead
        ? "next dev serves the working tree, uncommitted edits included"
        : "HEAD moved since up: next dev serves the working tree; migrations ran at upHead",
    checks,
  };
}

export function readOnlyQuery(query) {
  const body = query.trim().replace(/;\s*$/, "");
  if (!body) fail("db takes one SQL query");
  return `select * from (${body}) as result limit 50`;
}

async function db(args) {
  const query = readOnlyQuery(args[0]);
  const rows = await withSql(
    DATABASE_URL,
    (sql) =>
      sql.begin("read only", (tx) => tx.unsafe(query, [], { simple: false })),
    { connection: { statement_timeout: 10_000 } },
  );
  return { ok: true, database: DATABASE, shown: rows.length, rows: [...rows] };
}

async function startBrowser(state) {
  const { chromium } = await import("playwright-core");
  const exe = chromium.executablePath();
  if (!fs.existsSync(exe)) {
    fail(
      `no Chromium at ${exe}`,
      "never run playwright install here; ask Mike to install that revision",
    );
  }
  const portFile = path.join(PROFILE, "DevToolsActivePort");
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const flags = [
    "--headless=new",
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    "--no-first-run",
    "--no-default-browser-check",
    "--window-size=1280,800",
    `--user-data-dir=${PROFILE}`,
    "about:blank",
  ];
  const child = spawn(exe, flags, { detached: true, stdio: "ignore" });
  child.unref();
  state.browser = track(child.pid, { marker: PROFILE });
  writeState(state);
  const cdpPort = await waitFor(
    () =>
      fs.existsSync(portFile) &&
      Number(fs.readFileSync(portFile, "utf8").split("\n")[0]),
    20_000,
    200,
  );
  if (!cdpPort) {
    await stopRecorded({ browser: state.browser });
    fail(
      "headless Chromium did not start",
      "try again; run down if it repeats",
    );
  }
  state.browser.cdpPort = cdpPort;
  writeState(state);
  fs.rmSync(SOCKET, { force: true });
  const driver = spawn(process.execPath, [SELF, "__driver"], {
    cwd: ROOT,
    detached: true,
    stdio: "ignore",
  });
  driver.unref();
  state.driver = track(driver.pid, { marker: SELF });
  writeState(state);
  if (!(await waitFor(() => fs.existsSync(SOCKET), 30_000, 200))) {
    fail("the browser driver did not start", "run down, then try again");
  }
}

function assertOrigin(page, origin) {
  const url = page.url();
  if (!/^https?:/.test(url))
    fail("no app page is open", "run open <path> or login local");
  if (!sameOrigin(url, origin))
    fail(
      `the page is on ${new URL(url).origin}, not ${origin}`,
      "run open <path> to return",
    );
}

async function layoutSignature(page) {
  try {
    return await page.evaluate(async () => {
      await document.fonts.ready;
      const moving = document
        .getAnimations()
        .some(
          (a) =>
            a.playState === "running" &&
            a.effect?.getTiming().iterations !== Infinity,
        );
      const { scrollHeight } = document.documentElement;
      return moving
        ? null
        : `${location.href}|${scrollHeight}|${document.body.innerText.length}`;
    });
  } catch {
    return null;
  }
}

async function settle(page, inflight) {
  await page.waitForLoadState("load");
  const deadline = Date.now() + NAV_TIMEOUT_MS;
  for (let stable = 0, last = null; Date.now() < deadline; ) {
    await page.waitForTimeout(100);
    const signature = inflight.size ? null : await layoutSignature(page);
    stable = signature && signature === last ? stable + 1 : 0;
    if (stable >= 5) return true;
    last = signature;
  }
  return false;
}

async function locate(build, what) {
  for (const exact of [true, false]) {
    const count = await build(exact).count();
    if (count === 1) return build(exact);
    if (count > 1)
      fail(
        `${count} elements match ${what}`,
        "run snapshot; use a longer, unique name",
      );
  }
  fail(
    `no ${what} on this page`,
    "run snapshot to see roles and accessible names",
  );
}

async function act(page, origin, command, args) {
  if (command === "open" || command === "login") {
    const target = command === "open" ? args[0] : "/login";
    const response = await page.goto(new URL(target, origin).href, {
      waitUntil: "load",
      timeout: NAV_TIMEOUT_MS,
    });
    assertOrigin(page, origin);
    if (command === "open") return { status: response?.status() };
    if (new URL(page.url()).pathname === "/login") {
      const button = page.getByRole("button", { name: "Continue locally" });
      if (!(await button.count()))
        fail("/login has no Continue locally", "run doctor");
      await Promise.all([
        page.waitForURL((u) => u.pathname === "/dashboard", {
          timeout: NAV_TIMEOUT_MS,
        }),
        button.click(),
      ]);
    }
    return { user: DEV_USER.email };
  }
  assertOrigin(page, origin);
  if (command === "click") {
    const by = (exact) => page.getByRole(args[0], { name: args[1], exact });
    await (
      await locate(by, `${args[0]} "${args[1]}"`)
    ).click({ timeout: 10_000 });
  }
  if (command === "fill") {
    const by = (exact) =>
      page
        .getByLabel(args[0], { exact })
        .or(page.getByPlaceholder(args[0], { exact }));
    await (
      await locate(by, `field "${args[0]}"`)
    ).fill(args[1], { timeout: 10_000 });
  }
  if (command === "press") await page.keyboard.press(args[0]);
  return {};
}

async function capture(page, flags) {
  const width = page.viewportSize().width;
  const slug = new URL(page.url()).pathname
    .replace(/\W+/g, "-")
    .replace(/^-|-$/g, "");
  fs.mkdirSync(EVIDENCE_ROOT, { recursive: true });
  const at = head();
  const file = evidenceFile({
    root: fs.realpathSync(EVIDENCE_ROOT),
    worktree: fs.realpathSync(ROOT),
    pr: flags.pr,
    head: at,
    name: flags.name ?? (slug || "home"),
    width,
  });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, fullPage: Boolean(flags.full) });
  return { file, head: at };
}

async function runDriver() {
  const state = readState();
  const { chromium } = await import("playwright-core");
  const browser = await chromium.connectOverCDP(
    `http://127.0.0.1:${state.browser.cdpPort}`,
    {
      timeout: NAV_TIMEOUT_MS,
    },
  );
  const context = browser.contexts()[0];
  await context.addInitScript((css) => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    });
  }, HIDE_NEXT_DEV_BADGE);
  const page = context.pages()[0] ?? (await context.newPage());
  const errors = [];
  const inflight = new Set();
  const listen = (tab) => {
    tab.on(
      "console",
      (m) =>
        m.type() === "error" &&
        errors.push({ type: "console", text: m.text() }),
    );
    tab.on("pageerror", (e) =>
      errors.push({ type: "pageerror", text: e.message }),
    );
    tab.on("response", (r) => {
      if (r.status() >= 400 && sameOrigin(r.url(), state.origin)) {
        errors.push({ type: "http", status: r.status(), url: r.url() });
      }
    });
    tab.on("requestfailed", (r) => {
      const text = r.failure().errorText;
      if (!text.includes("ERR_ABORTED"))
        errors.push({ type: "requestfailed", url: r.url(), text });
    });
  };
  context.pages().forEach(listen);
  context.on("page", listen);
  page.on(
    "request",
    (r) => r.resourceType() !== "eventsource" && inflight.add(r),
  );
  page.on("requestfinished", (r) => inflight.delete(r));
  page.on("requestfailed", (r) => inflight.delete(r));
  const width = state.width ?? 1280;
  await page.setViewportSize({ width, height: WIDTHS[width] });

  const observe = async () => {
    const details = { width: page.viewportSize().width };
    try {
      Object.assign(details, { url: page.url(), title: await page.title() });
    } catch {}
    return { ...details, errors: errors.splice(0) };
  };
  const handle = async ({ command, args, flags }) => {
    try {
      if (command === "console") return { ok: true, ...(await observe()) };
      if (flags.width) {
        await page.setViewportSize({
          width: flags.width,
          height: WIDTHS[flags.width],
        });
        writeState({ ...readState(), width: flags.width });
      }
      const result = {
        ok: true,
        ...(await act(page, state.origin, command, args)),
      };
      result.settled = await settle(page, inflight);
      if (!result.settled)
        result.pending = [...inflight].slice(0, 5).map((r) => r.url());
      assertOrigin(page, state.origin);
      if (command === "snapshot")
        result.snapshot = await page.locator("body").ariaSnapshot();
      if (command === "screenshot")
        Object.assign(result, await capture(page, flags));
      await sleep(LATE_ERROR_GRACE_MS);
      return { ...result, ...(await observe()) };
    } catch (error) {
      await sleep(LATE_ERROR_GRACE_MS);
      return { ...errorResult(error), ...(await observe()) };
    }
  };

  let queue = Promise.resolve();
  const server = net.createServer((socket) => {
    let body = "";
    socket.on("error", () => socket.destroy());
    socket.on("data", (chunk) => {
      body += chunk;
      if (!body.endsWith("\n")) return;
      queue = queue.then(async () =>
        socket.end(`${JSON.stringify(await handle(JSON.parse(body)))}\n`),
      );
    });
  });
  await new Promise((resolve) => server.listen(SOCKET, resolve));
  fs.chmodSync(SOCKET, 0o600);
  await new Promise((resolve) => browser.on("disconnected", resolve));
  server.close();
  fs.rmSync(SOCKET, { force: true });
}

function callDriver(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    const socket = net.connect(SOCKET);
    socket.setTimeout(DRIVE_TIMEOUT_MS, () =>
      socket.destroy(
        new CliError(
          "the browser driver did not answer in time",
          "run down, then up",
        ),
      ),
    );
    socket.on("connect", () => socket.write(`${JSON.stringify(request)}\n`));
    socket.on("data", (chunk) => (body += chunk));
    socket.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(
          new CliError(
            "the browser driver closed without an answer",
            "run down, then up",
          ),
        );
      }
    });
    socket.on("error", (error) =>
      reject(
        error instanceof CliError
          ? error
          : new CliError(
              `the browser driver is unreachable: ${error.message}`,
              "run down, then up",
            ),
      ),
    );
  });
}

async function drive(command, args, flags) {
  const state = readState();
  if (!state?.origin) fail("nothing running for this worktree", "run up");
  if (!owns(state.server))
    fail(`pid ${state.server.pid} from up is gone`, "run down, then up");
  if (command === "console" && !owns(state.driver))
    fail("no browser yet", "run login local or open <path> first");
  if (!owns(state.browser) || !owns(state.driver)) {
    await stopRecorded({ driver: state.driver, browser: state.browser });
    await startBrowser(state);
  }
  return callDriver({ command, args, flags });
}

async function main(argv) {
  let result;
  let command;
  try {
    const parsed = parseArgs(argv);
    command = parsed.command;
    if (command === "help") {
      process.stdout.write(HELP);
      return 0;
    }
    if (command === "__driver") {
      await runDriver();
      return 0;
    }
    const handler = { up, doctor, down, db }[command];
    result = handler
      ? await handler(parsed.args, parsed.flags)
      : await drive(command, parsed.args, parsed.flags);
  } catch (error) {
    result = errorResult(error);
  }
  process.stdout.write(`${JSON.stringify({ command, ...result }, null, 2)}\n`);
  return result.ok ? 0 : 1;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === SELF) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
