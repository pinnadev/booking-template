"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { GraphQLRequestError } from "@/graphql/client";

export interface Mutation<TArgs extends unknown[], TResult> {
  /** Resolves with the result, or null when it failed (the error is then in `errorCode`). Never rejects. */
  run: (...args: TArgs) => Promise<TResult | null>;
  pending: boolean;
  /** GraphQL `extensions.code` of the last failure (`NOT_FOUND`, `DEADLINE_PASSED`…), for the UI to translate. */
  errorCode: string | null;
  /** Fields rejected by the server's validation, when `errorCode` is `INVALID_INPUT`. */
  invalidFields: string[];
  reset: () => void;
}

/**
 * Runs a write (usually a GraphQL mutation), then refreshes the server components
 * so the page shows the new state. Errors never escape: they land in `errorCode`.
 */
export function useMutation<TArgs extends unknown[], TResult>(
  mutation: (...args: TArgs) => Promise<TResult>,
  { refresh = true }: { refresh?: boolean } = {},
): Mutation<TArgs, TResult> {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<string[]>([]);

  function reset() {
    setErrorCode(null);
    setInvalidFields([]);
  }

  function run(...args: TArgs): Promise<TResult | null> {
    reset();
    return new Promise((resolve) => {
      startTransition(async () => {
        try {
          const result = await mutation(...args);
          if (refresh) router.refresh();
          resolve(result);
        } catch (error) {
          if (error instanceof GraphQLRequestError) {
            setErrorCode(error.code);
            setInvalidFields(error.fields);
          } else {
            console.error(error);
            setErrorCode("UNKNOWN");
          }
          resolve(null);
        }
      });
    });
  }

  return { run, pending, errorCode, invalidFields, reset };
}
