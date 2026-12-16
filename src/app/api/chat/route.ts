import OpenAI from "openai";
import { z } from "zod";
import { MAX_QUESTION_LENGTH } from "@/domain/assistant";
import { LOCALES } from "@/domain/localized";
import { now } from "@/server/clock";
import { isAssistantConfigured } from "@/server/integrations/openai";
import { answerGuestQuestion } from "@/server/services/assistant";
import { NotFoundError } from "@/domain/errors";
import { getGuestView } from "@/server/services/guest";
import { clientIp, hit } from "@/server/rate-limit";

/** Each question is a paid model call: cap them per guest link and per address. */
const CHAT_WINDOW_MS = 10 * 60_000;
const MAX_QUESTIONS_PER_TOKEN = 20;
const MAX_QUESTIONS_PER_IP = 40;

const bodySchema = z.object({
  token: z.string().min(1).max(100),
  locale: z.enum(LOCALES),
  question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
});

/**
 * POST { token, locale, question } → { answer }. The guest token scopes the answer to one
 * guidebook; the earlier exchanges are read from the database (see `answerGuestQuestion`).
 */
export async function POST(request: Request) {
  if (!isAssistantConfigured()) {
    return Response.json({ error: "ASSISTANT_NOT_CONFIGURED" }, { status: 503 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });

  const allowed =
    hit(`chat:ip:${clientIp(request.headers)}`, MAX_QUESTIONS_PER_IP, CHAT_WINDOW_MS) &&
    hit(`chat:token:${parsed.data.token}`, MAX_QUESTIONS_PER_TOKEN, CHAT_WINDOW_MS);
  if (!allowed) return Response.json({ error: "RATE_LIMITED" }, { status: 429 });

  try {
    const view = await getGuestView(parsed.data.token, await now());
    const { answer } = await answerGuestQuestion({
      view,
      locale: parsed.data.locale,
      question: parsed.data.question,
    });
    return Response.json({ answer });
  } catch (error) {
    if (error instanceof NotFoundError) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
    console.error(`[assistant] ${describeFailure(error)}`, error);
    return Response.json({ error: "ASSISTANT_FAILED" }, { status: 502 });
  }
}

/**
 * One line for the server logs that says what to fix: a wrong key or model, no credit
 * left, an answer cut short… The guest only sees that the assistant is unavailable.
 */
function describeFailure(error: unknown): string {
  if (error instanceof OpenAI.APIError) {
    const hints: Record<number, string> = {
      401: "invalid OPENAI_API_KEY",
      403: "this key cannot use the model or the project",
      404: "unknown OPENAI_MODEL",
      429: "rate limit or no credit left on the OpenAI account",
    };
    return `OpenAI ${error.status ?? "?"} ${error.code ?? ""}: ${hints[error.status ?? 0] ?? error.message}`;
  }
  return error instanceof Error ? error.message : String(error);
}
