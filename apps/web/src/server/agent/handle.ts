import "server-only";

import { TRPCError } from "@trpc/server";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";

import { agentTokenFromHeader } from "@/lib/agent-access/token";
import { MANUAL_SOA_MAX_BYTES } from "@/lib/files/sniff-upload";
import { runWithRequestCache } from "@/server/lib/request-cache";
import {
  agentTokenService,
  type AgentCaller,
} from "@/server/services/agent-token.service";

import { describeInput, readInput, type AgentOperation } from "./operation";
import { AGENT_OPERATIONS } from "./registry";

/** The largest statement file, plus room for the other form fields. */
const MAX_BODY_BYTES = MANUAL_SOA_MAX_BYTES + 1024 * 1024;
const MANIFEST_PATH = "/api/agent/manifest";

function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

function refuse(status: number, code: string, error: string, extra?: object) {
  return json({ error, code, ...extra }, status);
}

function manifest(caller: AgentCaller) {
  return {
    app: "kame-finance",
    version: 1,
    account: { id: caller.userId, label: caller.accountLabel },
    scopes: caller.scopes,
    operations: AGENT_OPERATIONS.map((operation) => ({
      id: operation.id,
      title: operation.title,
      method: operation.method,
      path: operation.path,
      access: operation.access,
      risk: operation.risk,
      input: describeInput(operation),
    })),
  };
}

async function runOperation(
  operation: AgentOperation,
  caller: AgentCaller,
  request: Request,
): Promise<Response> {
  if (!caller.scopes.includes(operation.access)) {
    return refuse(403, "read_only_token", "This token can only read.");
  }
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return refuse(413, "too_large", "The request is too large.");
  }
  const input = await readInput(operation, request);
  if (!input.success) {
    return refuse(400, "invalid_input", "Check the input.", {
      issues: input.error.issues.map(({ path, message }) => ({
        field: path.join("."),
        message,
      })),
    });
  }
  try {
    const run = () => operation.run(caller.userId, input.data as never);
    const result = await (operation.access === "read"
      ? runWithRequestCache(run)
      : run());
    if (result == null) return refuse(404, "not_found", "Not found.");
    return json(result);
  } catch (error) {
    if (error instanceof TRPCError) {
      const status = getHTTPStatusCodeFromError(error);
      if (status < 500) {
        return refuse(status, error.code.toLowerCase(), error.message);
      }
    }
    console.error(
      `[agent] ${operation.id} failed`,
      error instanceof Error ? error.name : typeof error,
    );
    return refuse(500, "internal_error", "Something went wrong.");
  }
}

/**
 * The only door for agent tokens. A request reaches a service only when its
 * method and path are in the registry; the browser session is never consulted.
 */
export async function handleAgentRequest(request: Request): Promise<Response> {
  const token = agentTokenFromHeader(request.headers.get("authorization"));
  const caller = token ? await agentTokenService.resolve(token) : null;
  if (!caller) {
    return json(
      { error: "Missing, expired or revoked token.", code: "unauthorized" },
      401,
      { "WWW-Authenticate": "Bearer" },
    );
  }
  if (caller.rateLimited) {
    return json(
      {
        error: "Too many requests. Try again in a minute.",
        code: "rate_limited",
      },
      429,
      { "Retry-After": "60" },
    );
  }

  const { pathname } = new URL(request.url);
  if (request.method === "GET" && pathname === MANIFEST_PATH) {
    return json(manifest(caller));
  }

  const operation = AGENT_OPERATIONS.find(
    (op) => op.method === request.method && op.path === pathname,
  );
  if (!operation) {
    return refuse(403, "not_listed", "This operation is not open to agents.");
  }
  if (operation.access === "read") {
    return runOperation(operation, caller, request);
  }

  const eventId = await agentTokenService
    .startWriteEvent(caller, { operation: operation.id, path: operation.path })
    .catch((error: unknown) => {
      console.error(
        `[agent] ${operation.id} not recorded, so not run`,
        error instanceof Error ? error.name : typeof error,
      );
      return null;
    });
  if (!eventId) {
    return refuse(
      500,
      "internal_error",
      "Something went wrong. Nothing changed.",
    );
  }
  const response = await runOperation(operation, caller, request);
  // The change is made by now, so a failure here must not read as a failed write.
  await agentTokenService
    .finishWriteEvent(eventId, response.status)
    .catch(() => console.error(`[agent] ${operation.id} status not recorded`));
  return response;
}
