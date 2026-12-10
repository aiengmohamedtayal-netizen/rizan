/**
 * Serverless AI Chat Proxy (/api/chat)
 * Compatible with Vercel Functions (Web Standard Request/Response) and Edge runtimes.
 * Reads AI_API_KEY, AI_BASE_URL, and AI_MODEL strictly from server environment variables.
 */

interface IncomingMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  systemPrompt?: string;
  messages?: IncomingMessage[];
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function getEnv(key: string): string {
  if (typeof process !== "undefined" && process.env) {
    return (process.env[key] || "").trim();
  }
  return "";
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204 });
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = getEnv("AI_API_KEY");
  const baseUrl = (
    getEnv("AI_BASE_URL") || "https://backend.sovereigneg.com/v1"
  ).replace(/\/+$/, "");
  const model = getEnv("AI_MODEL") || "SovereignEG/Qwen3.8-27B-FP8";

  if (!apiKey) {
    return jsonResponse(
      { error: "AI_API_KEY is not configured on the server" },
      503
    );
  }

  let payload: ChatRequestBody;
  try {
    payload = (await request.json()) as ChatRequestBody;
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const incomingMessages = Array.isArray(payload.messages)
    ? payload.messages
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.trim().length > 0
        )
        .slice(-8)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 1500),
        }))
    : [];

  if (incomingMessages.length === 0) {
    return jsonResponse({ error: "messages array is required" }, 400);
  }

  const systemPrompt =
    typeof payload.systemPrompt === "string" && payload.systemPrompt.trim()
      ? payload.systemPrompt.slice(0, 4000)
      : "أنت مساعد عطور عربي فاخر وودود لمتجر ريزان.";

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 1400,
        temperature: 0.7,
        messages: [
          { role: "system", content: systemPrompt },
          ...incomingMessages,
        ],
      }),
    });

    if (!upstream.ok) {
      return jsonResponse(
        { error: `Upstream AI error (${upstream.status})` },
        502
      );
    }

    const data = (await upstream.json()) as {
      choices?: { message?: { content?: string | null } }[];
    };
    const rawText = data?.choices?.[0]?.message?.content || "";
    const text = rawText
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .trim();

    if (!text) {
      return jsonResponse({ error: "Empty response from AI model" }, 502);
    }

    return jsonResponse({ text, model });
  } catch (err) {
    return jsonResponse(
      {
        error:
          err instanceof Error ? err.message : "Failed to reach AI upstream",
      },
      502
    );
  }
}
