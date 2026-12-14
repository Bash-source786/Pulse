export type AgentSubmission = { status: 'not_configured'; message: string };

/**
 * Gateway adapter boundary.
 * Implement this only after confirming the installed OpenClaw Gateway's supported
 * authentication and task/session API. Do not guess endpoint paths or payloads.
 */
export async function submitToAgent(_task: string): Promise<AgentSubmission> {
  const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL;
  const gatewayToken = process.env.OPENCLAW_GATEWAY_TOKEN;

  if (!gatewayUrl || !gatewayToken) {
    return {
      status: 'not_configured',
      message: 'Tether is connected to its interface, but the agent gateway is not configured yet. No task was executed.',
    };
  }

  // Fail closed until the gateway contract is verified. Never report success here.
  return {
    status: 'not_configured',
    message: 'Gateway credentials are present, but the adapter is not enabled until its API contract is verified. No task was executed.',
  };
}
