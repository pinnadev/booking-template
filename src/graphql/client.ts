import type { TypedDocumentString } from "./generated/graphql";

export class GraphQLRequestError extends Error {
  constructor(
    message: string,
    readonly code: string,
    /** Paths of the inputs the server rejected (`INVALID_INPUT`), e.g. `["guestName"]`. */
    readonly fields: string[] = [],
  ) {
    super(message);
    this.name = "GraphQLRequestError";
  }
}

interface GraphQLResponse<TResult> {
  data?: TResult;
  errors?: { message: string; extensions?: { code?: string; fields?: string[] } }[];
}

/**
 * Sends a typed document to `/api/graphql` from the browser.
 * The result and variables are typed by codegen from the document itself.
 */
export async function gqlRequest<TResult, TVariables>(
  document: TypedDocumentString<TResult, TVariables>,
  ...[variables]: TVariables extends Record<string, never> ? [] : [TVariables]
): Promise<TResult> {
  let body: GraphQLResponse<TResult>;
  try {
    const response = await fetch("/api/graphql", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/graphql-response+json" },
      body: JSON.stringify({ query: document.toString(), variables }),
    });
    body = (await response.json()) as GraphQLResponse<TResult>;
  } catch {
    throw new GraphQLRequestError("Network error", "NETWORK_ERROR");
  }
  if (body.errors?.length) {
    const [error] = body.errors;
    throw new GraphQLRequestError(error.message, error.extensions?.code ?? "UNKNOWN", error.extensions?.fields ?? []);
  }
  if (!body.data) throw new GraphQLRequestError("Empty response", "UNKNOWN");
  return body.data;
}
