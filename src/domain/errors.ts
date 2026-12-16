/**
 * An expected failure whose `code` is safe to show the client (the GraphQL
 * layer exposes it as `extensions.code`, the UI translates it). Anything that
 * is not a `DomainError` is treated as a bug and masked.
 */
export class DomainError<TCode extends string = string> extends Error {
  constructor(
    readonly code: TCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError<"NOT_FOUND"> {
  constructor(message = "Not found") {
    super("NOT_FOUND", message);
  }
}

/** The request is valid but clashes with existing data (duplicate reference, last admin…). */
export class ConflictError<TCode extends string = string> extends DomainError<TCode> {}
