import { NextResponse } from "next/server";

type StudioRequest = {
  task?: unknown;
  prompt?: unknown;
  aspectRatio?: unknown;
  model?: unknown;
};

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI Studio is not configured yet. Add GEMINI_API_KEY to the server environment and try again." },
      { status: 503 },
    );
  }

  let body: StudioRequest;
  try {
    body = await request.json() as StudioRequest;
  } catch {
    return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  if ((body.task !== "image" && body.task !== "storyboard") ||
      typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 3000) {
    return NextResponse.json({ error: "Choose an AI Studio task and enter a prompt of up to 3,000 characters." }, { status: 400 });
  }

  if (body.task === "image") {
    const aspectRatio = ["1:1", "3:2", "2:3", "16:9", "9:16"].includes(String(body.aspectRatio))
      ? String(body.aspectRatio)
      : "1:1";
    const model = process.env.GEMINI_IMAGE_MODEL || "imagen-4.0-generate-001";
    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:predict?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instances: [{ prompt: body.prompt }], parameters: { sampleCount: 1, aspectRatio } }),
          signal: AbortSignal.timeout(90_000),
        },
      );
    } catch {
      return NextResponse.json({ error: "Could not reach the image generation service. Try again when your connection is available." }, { status: 502 });
    }
    if (!response.ok) {
      const error = response.status === 429
        ? "Image generation is busy right now. Please wait a moment and retry."
        : response.status === 400 || response.status === 404
          ? "Image generation is unavailable for the configured model or API project. Check Gemini API access and GEMINI_IMAGE_MODEL."
          : "The image service could not complete that request. Please try again.";
      return NextResponse.json({ error }, { status: response.status === 429 ? 429 : 502 });
    }
    const result = await response.json() as {
      predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
    };
    const image = result.predictions?.[0]?.bytesBase64Encoded;
    if (!image) return NextResponse.json({ error: "The image service did not return an image. Please try another prompt." }, { status: 502 });
    return NextResponse.json({
      image: `data:${result.predictions?.[0]?.mimeType || "image/png"};base64,${image}`,
    });
  }

  const requestedModel = body.model === "gemini-omni-1.2-flash"
    ? "gemini-omni-1.2-flash"
    : "gemini-2.5-flash";
  const model = process.env.GEMINI_VIDEO_MODEL || requestedModel;
  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{ text: `Create a concise, production-ready video storyboard for this idea: ${body.prompt}\n\nReturn 4-6 numbered scenes. For each scene include duration, visual action, camera direction, mood/lighting, and a standalone text-to-video scene prompt. Finish with one overall style and continuity note.` }],
          }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 1800 },
        }),
        signal: AbortSignal.timeout(45_000),
      },
    );
  } catch {
    return NextResponse.json({ error: "Could not reach the storyboard service. Check your connection and try again." }, { status: 502 });
  }
  if (!response.ok) {
    const error = response.status === 429
      ? "Storyboard generation is busy right now. Please wait a moment and retry."
      : response.status === 400 || response.status === 404
        ? `The selected video-planning model (${model}) is unavailable. Check your Gemini API access or select another model.`
        : "The AI service could not create a storyboard. Please try again.";
    return NextResponse.json({ error }, { status: response.status === 429 ? 429 : 502 });
  }
  const result = await response.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = result.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) return NextResponse.json({ error: "The AI returned an empty storyboard. Please try again." }, { status: 502 });
  return NextResponse.json({ text, model });
}
