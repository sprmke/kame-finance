import { createHash, randomBytes } from "node:crypto";

export const AGENT_TOKEN_PREFIX = "kame_agt_";
/** `kame_agt_` plus 32 random bytes in base64url. */
const AGENT_TOKEN_RE = /^kame_agt_[A-Za-z0-9_-]{43}$/;

export function generateAgentToken(): string {
  return `${AGENT_TOKEN_PREFIX}${randomBytes(32).toString("base64url")}`;
}

export function hashAgentToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function agentTokenDisplayPrefix(token: string): string {
  return token.slice(0, AGENT_TOKEN_PREFIX.length + 6);
}

/** The token in an `Authorization: Bearer` header, or null when it is not one of ours. */
export function agentTokenFromHeader(header: string | null): string | null {
  const token = /^Bearer +(\S+)$/i.exec(header ?? "")?.[1];
  return token && AGENT_TOKEN_RE.test(token) ? token : null;
}
