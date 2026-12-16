import { ASSISTANT_FAILURES } from "@/server/integrations/openai";
import { testAssistant } from "@/server/services/assistant";
import { hit } from "@/server/rate-limit";
import { GraphQLError } from "graphql";
import { requireAdmin, type Builder } from "../../builder";

export function defineAssistantTypes(builder: Builder) {
  const FailureEnum = builder.enumType("AssistantFailure", { values: ASSISTANT_FAILURES });

  const CheckRef = builder.objectRef<Awaited<ReturnType<typeof testAssistant>>>("AssistantCheck").implement({
    fields: (t) => ({
      ok: t.exposeBoolean("ok"),
      model: t.exposeString("model", { nullable: true }),
      reason: t.field({ type: FailureEnum, nullable: true, resolve: (check) => check.reason }),
      detail: t.exposeString("detail", { nullable: true, description: "OpenAI's own message, for admins." }),
      durationMs: t.exposeInt("durationMs"),
    }),
  });

  builder.mutationFields((t) => ({
    testAssistant: t.field({
      type: CheckRef,
      description: "Sends one tiny request to OpenAI with the server's settings and says what fails, if anything.",
      resolve: (_, __, context) => {
        const admin = requireAdmin(context);
        // Each test is a paid call.
        if (!hit(`assistant-test:${admin.userId}`, 10, 10 * 60_000)) {
          throw new GraphQLError("Too many requests", { extensions: { code: "RATE_LIMITED" } });
        }
        return testAssistant();
      },
    }),
  }));
}
