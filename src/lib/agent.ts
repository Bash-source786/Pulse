export type AgentSubmission =
  | { status: "completed"; message: string; model: string }
  | { status: "not_configured"; message: string }
  | { status: "failed"; message: string };

function gatewayEndpoint(base: string): string {
  const url = new URL(base);
  const internalRailwayHost = url.hostname.endsWith(".railway.internal");
  const localHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && (internalRailwayHost || localHost))) {
    throw new Error("The OpenClaw gateway must use HTTPS, or Railway's private internal network.");
  }
  return new URL("/v1/chat/completions", url).toString();
}

/**
 * OpenClaw's documented OpenAI-compatible Chat Completions endpoint.
 * The bearer token remains server-side and must be treated as full operator access.
 */
export async function submitToAgent(task: string): Promise<AgentSubmission> {
  const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL;
  const gatewayToken = process.env.OPENCLAW_GATEWAY_TOKEN;

  if (!gatewayUrl || !gatewayToken) {
    return {
      status: "not_configured",
      message: "The private workspace is running, but its OpenClaw gateway credentials have not been connected. No task was executed.",
    };
  }

  try {
    const endpoint = gatewayEndpoint(gatewayUrl);
    const model = process.env.OPENCLAW_MODEL || "openclaw/default";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${gatewayToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        user: "tether-owner",
        stream: false,
        messages: [{ role: "user", content: task }],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      const message = response.status === 404
        ? "The gateway is reachable, but its Chat Completions endpoint is not enabled."
        : response.status === 401 || response.status === 403
          ? "The gateway rejected its credentials. Check the server-side token."
          : `The gateway returned HTTP ${response.status}. No successful result was received.`;
      return { status: "failed", message };
    }

    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null || !("choices" in data)) {
      return { status: "failed", message: "The gateway returned an unexpected response. No completion was recorded." };
    }

    const choices = (data as { choices?: Array<{ message?: { content?: unknown } }> }).choices;
    const content = choices?.[0]?.message?.content;
    const message = typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((part) => typeof part === "object" && part !== null && "text" in part
          ? String((part as { text: unknown }).text)
          : "").join("")
        : "";

    if (!message.trim()) {
      return { status: "failed", message: "The gateway returned no assistant text. No completion was recorded." };
    }

    return { status: "completed", message, model };
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "The gateway did not respond within 60 seconds."
      : "Tether could not reach the configured OpenClaw gateway. Check its URL and network access.";
    return { status: "failed", message };
  }
}
