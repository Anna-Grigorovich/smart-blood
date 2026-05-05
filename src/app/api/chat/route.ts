import type { NextRequest } from "next/server";
import { GoogleGenerativeAI, type Content } from "@google/generative-ai";
import { chatRequestSchema } from "@/features/chat/lib/schemas";
import { trimContext } from "@/features/chat/lib/context-builder";
import { buildSystemPrompt } from "@/features/chat/lib/system-prompt";

export const runtime = "nodejs";

const GEMINI_MODEL = "gemini-2.5-flash";

interface ApiError {
  error: string;
  code: string;
}

function errorResponse(status: number, body: ApiError) {
  return Response.json(body, { status });
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(503, {
      code: "KEY_NOT_CONFIGURED",
      error:
        "GEMINI_API_KEY not configured. Add it to .env.local and restart dev server.",
    });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return errorResponse(400, {
      code: "INVALID_JSON",
      error: "Request body must be JSON.",
    });
  }

  const parsed = chatRequestSchema.safeParse(json);
  if (!parsed.success) {
    return errorResponse(400, {
      code: "INVALID_REQUEST",
      error: "Request shape is invalid.",
    });
  }

  const { messages, context } = parsed.data;
  const trimmed = trimContext(context);

  // Last user message is the new prompt; prior messages form the chat history.
  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== "user") {
    return errorResponse(400, {
      code: "INVALID_REQUEST",
      error: "The final message must come from the user.",
    });
  }
  const history: Content[] = messages.slice(0, -1).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  let stream: AsyncIterable<{ text: () => string }>;
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: buildSystemPrompt(trimmed),
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 1500,
      },
    });
    const chat = model.startChat({ history });
    const result = await chat.sendMessageStream(lastMessage.content);
    stream = result.stream;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error("[chat] failed to start stream", detail);
    const overloaded = /\b503\b|service unavailable|high demand|overloaded/i.test(detail);
    const quota = /\b429\b|quota|rate limit/i.test(detail);
    if (overloaded) {
      return errorResponse(503, {
        code: "GEMINI_OVERLOADED",
        error:
          "Gemini is temporarily overloaded. This is on Google's side — wait 30–60 seconds and try again.",
      });
    }
    if (quota) {
      return errorResponse(429, {
        code: "GEMINI_QUOTA_EXCEEDED",
        error:
          "Gemini quota exceeded. Wait a minute and retry, or check your billing/plan.",
      });
    }
    return errorResponse(500, {
      code: "GEMINI_FAILURE",
      error: "We couldn't reach the AI chat service. Check your API key and try again.",
    });
  }

  const encoder = new TextEncoder();
  const responseStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const text = chunk.text();
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.close();
      } catch (err) {
        console.error("[chat] stream error", err);
        try {
          controller.error(err);
        } catch {
          /* controller may already be closed */
        }
      }
    },
  });

  return new Response(responseStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
