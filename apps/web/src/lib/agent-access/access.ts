export const AGENT_ACCESS_LEVELS = ["read", "read_write"] as const;
export type AgentAccessLevel = (typeof AGENT_ACCESS_LEVELS)[number];

export const AGENT_TOKEN_DEFAULT_DAYS = 180;
export const AGENT_TOKEN_MIN_DAYS = 30;
export const AGENT_TOKEN_MAX_DAYS = 365;

export type AgentScope = "read" | "write";

export function scopesForAccess(access: AgentAccessLevel): string {
  return access === "read_write" ? "read write" : "read";
}

export function parseScopes(scopes: string): AgentScope[] {
  return scopes
    .split(" ")
    .filter((s): s is AgentScope => s === "read" || s === "write");
}
