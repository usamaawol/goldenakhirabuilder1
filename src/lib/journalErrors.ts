export type JournalValidationCode =
  | "titleRequired"
  | "titleTooLong"
  | "contentRequired"
  | "contentTooLong"
  | "invalidCategory"
  | "invalidDate";

export class JournalValidationError extends Error {
  readonly code: JournalValidationCode;

  constructor(code: JournalValidationCode) {
    super(`Journal input is invalid: ${code}`);
    this.name = "JournalValidationError";
    this.code = code;
  }
}

/** Thrown when an edit is based on an older revision than the stored entry. */
export class JournalConflictError extends Error {
  constructor() {
    super("Journal entry was updated elsewhere");
    this.name = "JournalConflictError";
  }
}

/** Thrown before a write when the authenticated user does not own the entry. */
export class JournalOwnershipError extends Error {
  constructor() {
    super("Journal entry is not owned by this user");
    this.name = "JournalOwnershipError";
  }
}

export function isJournalConflictError(error: unknown): boolean {
  return error instanceof JournalConflictError
    || (typeof error === "object" && error !== null && "name" in error && error.name === "JournalConflictError");
}

export function isJournalOwnershipError(error: unknown): boolean {
  return error instanceof JournalOwnershipError
    || (typeof error === "object" && error !== null && "name" in error && error.name === "JournalOwnershipError");
}
