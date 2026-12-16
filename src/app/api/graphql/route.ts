import { GraphQLError } from "graphql";
import { createYoga } from "graphql-yoga";
import { ZodError } from "zod";
import { DomainError } from "@/domain/errors";
import { resolveAdminSession } from "@/server/auth/session";
import { SESSION_COOKIE } from "@/server/auth/session-token";
import { now } from "@/server/clock";
import type { GraphQLContext } from "@/server/graphql/builder";
import { schema } from "@/server/graphql/schema";

const yoga = createYoga<object, GraphQLContext>({
  schema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
  graphiql: process.env.NODE_ENV !== "production",
  // No file uploads over GraphQL (photos go to /api/admin/images).
  multipart: false,
  context: async ({ request }) => {
    const sessionCookie = request.headers
      .get("cookie")
      ?.split("; ")
      .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
      ?.slice(SESSION_COOKIE.length + 1);
    return { now: await now(), admin: await resolveAdminSession(sessionCookie) };
  },
  maskedErrors: {
    maskError(error, message) {
      const original = error instanceof GraphQLError ? error.originalError : error;
      // Expected failures (see `DomainError`): their code is part of the API.
      if (original instanceof DomainError) {
        return new GraphQLError(original.message, { extensions: { code: original.code } });
      }
      // Input rejected by a zod schema in a service: say which fields, so the form can point at them.
      if (original instanceof ZodError) {
        const fields = [...new Set(original.issues.map((issue) => issue.path.join(".")))];
        return new GraphQLError("Invalid input", { extensions: { code: "INVALID_INPUT", fields } });
      }
      // Errors raised on purpose as GraphQLError (validation, `requireAdmin`) are already safe.
      if (error instanceof GraphQLError && (!error.originalError || error.originalError instanceof GraphQLError))
        return error;
      console.error(original ?? error);
      return new GraphQLError(message, { extensions: { code: "INTERNAL_SERVER_ERROR" } });
    },
  },
});

export async function GET(request: Request) {
  return yoga.handleRequest(request, {});
}

/**
 * Only JSON bodies: a form on another site can post `text/plain`, `multipart/form-data`
 * or `application/x-www-form-urlencoded` without a CORS preflight, never JSON.
 * The session cookie is already `SameSite=Lax`; this closes the gap for same-site origins.
 */
export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json" && contentType !== "application/graphql+json") {
    return Response.json({ errors: [{ message: "Unsupported content type" }] }, { status: 415 });
  }
  return yoga.handleRequest(request, {});
}
