import SchemaBuilder from "@pothos/core";
import { GraphQLError } from "graphql";
import type { AdminSession } from "@/server/auth/session-token";

export interface GraphQLContext {
  /** Current instant for business rules (see `server/clock.ts`). */
  now: Date;
  admin: AdminSession | null;
}

/**
 * Code-first schema: each type lives next to its resolvers in `types/`, and
 * TypeScript checks resolvers against the service layer.
 *
 * The builder is made by a function, not shared by the modules: `schema.ts` makes one
 * and hands it to each `defineXTypes`. With a module-level builder, a hot reload in
 * development re-ran a type module against the builder that already held its types
 * ("Duplicate typename"), and the whole API answered 500 until a restart.
 */
export function createBuilder() {
  const builder = new SchemaBuilder<{
    Context: GraphQLContext;
    Scalars: {
      DateTime: { Input: Date; Output: Date };
      JSON: { Input: unknown; Output: unknown };
    };
    DefaultFieldNullability: false;
  }>({ defaultFieldNullability: false });

  builder.queryType({});
  builder.mutationType({});

  builder.scalarType("DateTime", {
    description: "ISO 8601 instant, always UTC on the wire. Display it in Europe/Paris.",
    serialize: (value) => value.toISOString(),
    parseValue: (value) => {
      const date = new Date(String(value));
      if (Number.isNaN(date.getTime())) throw new GraphQLError("Invalid DateTime");
      return date;
    },
  });

  builder.scalarType("JSON", {
    description:
      "Validated JSON document (guidebook content, pricing). Its shape is defined by the zod schemas in src/domain.",
    serialize: (value) => value,
    parseValue: (value) => value,
  });

  return builder;
}

export type Builder = ReturnType<typeof createBuilder>;

/** Guard for admin-only fields. */
export function requireAdmin(context: GraphQLContext): AdminSession {
  if (!context.admin) throw new GraphQLError("Admin session required", { extensions: { code: "UNAUTHENTICATED" } });
  return context.admin;
}
