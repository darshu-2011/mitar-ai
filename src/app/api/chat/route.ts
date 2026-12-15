import { NextResponse } from "next/server";

type ChatMessage = { role: "user" | "model"; text: string };

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 100_000) {
    return NextResponse.json({ error: "The conversation is too large. Start a new chat or remove older messages." }, { status: 413 });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI chat is not configured yet. Add GEMINI_API_KEY to the server environment and try again." },
      { status: 503 },
    );
  }

  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 40) {
    return NextResponse.json({ error: "Send between 1 and 40 messages to continue." }, { status: 400 });
  }
  const messages = body.messages as ChatMessage[];
  if (messages.some((message) =>
    !message || !["user", "model"].includes(message.role) ||
    typeof message.text !== "string" || message.text.trim().length === 0 || message.text.length > 16000
  )) {
    return NextResponse.json({ error: "One or more messages are invalid or too long." }, { status: 400 });
  }
  if (messages.reduce((total, message) => total + message.text.length, 0) > 32_000) {
    return NextResponse.json({ error: "The conversation is too large. Start a new chat or remove older messages." }, { status: 413 });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  let upstream: Response;
  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: messages.map(({ role, text }) => ({ role, parts: [{ text }] })),
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
        signal: AbortSignal.timeout(45_000),
      },
    );
  } catch {
    return NextResponse.json({ error: "Could not reach the AI service. Check your connection and try again." }, { status: 502 });
  }

  if (!upstream.ok) {
    const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 502;
    const error = upstream.status === 429
      ? "The AI service is busy right now. Please wait a moment and retry."
      : upstream.status === 400 || upstream.status === 404
        ? "The configured Gemini model or request is unavailable. Check GEMINI_MODEL in your server environment."
        : "The AI service could not complete that request. Please try again.";
    return NextResponse.json({ error }, { status });
  }

  let data: { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  try {
    data = await upstream.json() as typeof data;
  } catch {
    return NextResponse.json({ error: "The AI service returned an unreadable response. Please retry your message." }, { status: 502 });
  }
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) {
    return NextResponse.json({ error: "The AI returned an empty response. Please retry your message." }, { status: 502 });
  }
  return NextResponse.json({ text });
}
