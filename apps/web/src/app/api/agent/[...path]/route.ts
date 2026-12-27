import { handleAgentRequest } from "@/server/agent/handle";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export {
  handleAgentRequest as GET,
  handleAgentRequest as POST,
  handleAgentRequest as PUT,
  handleAgentRequest as PATCH,
  handleAgentRequest as DELETE,
};
