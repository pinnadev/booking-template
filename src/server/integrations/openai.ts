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
  const response = await client.responses.create({
    model,
    instructions: params.instructions,
    input: params.messages.map((message) => ({ role: message.role, content: message.content })),
    // Two or three sentences: a long output means the model went off its instructions.
    max_output_tokens: 600,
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
  return answerSchema.parse(JSON.parse(response.output_text));
}
