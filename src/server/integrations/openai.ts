import "server-only";
import OpenAI from "openai";
import { z } from "zod";
import { ASSISTANT_OUTCOMES } from "@/domain/assistant";
import { DomainError } from "@/domain/errors";
import { env } from "@/lib/env";

export class AssistantNotConfiguredError extends DomainError<"ASSISTANT_NOT_CONFIGURED"> {
  constructor() {
    super("ASSISTANT_NOT_CONFIGURED", "OPENAI_API_KEY or OPENAI_MODEL is empty: the guest assistant is disabled.");
  }
}

/** The model answered, but not with a usable answer (cut short, refused, malformed). */
export class AssistantFailedError extends DomainError<"ASSISTANT_FAILED"> {
  constructor(reason: string) {
    super("ASSISTANT_FAILED", `OpenAI gave no usable answer: ${reason}`);
  }
}

/**
 * Reasoning models (gpt-5…, o1, o3, o4…) think before answering, and that thinking
 * counts in `max_output_tokens`: with a tight budget they spend it all and return no text.
 */
export function isReasoningModel(model: string): boolean {
  return /^(gpt-5|o\d)/.test(model);
}

let client: OpenAI | undefined;

export function isAssistantConfigured(): boolean {
  return Boolean(env().OPENAI_API_KEY && env().OPENAI_MODEL);
}

function openai(): { client: OpenAI; model: string } {
  const { OPENAI_API_KEY, OPENAI_MODEL } = env();
  if (!OPENAI_API_KEY || !OPENAI_MODEL) throw new AssistantNotConfiguredError();
  client ??= new OpenAI({ apiKey: OPENAI_API_KEY });
  return { client, model: OPENAI_MODEL };
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const answerSchema = z.object({ answer: z.string().min(1), outcome: z.enum(ASSISTANT_OUTCOMES) });
export type GeneratedAnswer = z.infer<typeof answerSchema>;

/**
 * Sends the conversation and returns the answer with how it was handled. The model
 * must reply with this JSON shape (structured output), so the outcome is reliable
 * enough to sort questions in the back-office.
 */
export async function generateAnswer(params: {
  instructions: string;
  messages: ChatMessage[];
}): Promise<GeneratedAnswer> {
  const { client, model } = openai();
  const reasoning = isReasoningModel(model);
  const response = await client.responses.create({
    model,
    instructions: params.instructions,
    input: params.messages.map((message) => ({ role: message.role, content: message.content })),
    // The answer is two or three sentences; a reasoning model also needs room to think,
    // kept short (the guidebook is the only source, there is little to work out).
    max_output_tokens: reasoning ? 4000 : 800,
    ...(reasoning && { reasoning: { effort: "low" as const } }),
    text: {
      format: {
        type: "json_schema",
        name: "guidebook_answer",
        strict: true,
        schema: {
          type: "object",
          properties: {
            answer: { type: "string" },
            outcome: { type: "string", enum: [...ASSISTANT_OUTCOMES] },
          },
          required: ["answer", "outcome"],
          additionalProperties: false,
        },
      },
    },
  });
  if (response.status === "incomplete") {
    throw new AssistantFailedError(`cut short (${response.incomplete_details?.reason ?? "unknown"})`);
  }
  if (!response.output_text) throw new AssistantFailedError("empty output (refusal or no text)");
  const parsed = answerSchema.safeParse(safeJson(response.output_text));
  if (!parsed.success) throw new AssistantFailedError("output does not match the answer schema");
  return parsed.data;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
