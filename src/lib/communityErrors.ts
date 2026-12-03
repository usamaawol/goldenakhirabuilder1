export type CommunityValidationCode =
  | "userIdRequired"
  | "contentRequired"
  | "contentTooLong"
  | "commentRequired"
  | "commentTooLong"
  | "commentLimitReached"
  | "invalidReportReason"
  | "reportDetailsTooLong";

export class CommunityValidationError extends Error {
  readonly code: CommunityValidationCode;

  constructor(code: CommunityValidationCode) {
    super(`Community input is invalid: ${code}`);
    this.name = "CommunityValidationError";
    this.code = code;
  }
}

/** Raised before a write when the authenticated user does not own the content. */
export class CommunityOwnershipError extends Error {
  constructor() {
    super("Community content is not owned by this user");
    this.name = "CommunityOwnershipError";
  }
}

/** Raised when a deterministic document already exists (duplicate like/report submission). */
export class CommunityConflictError extends Error {
  constructor() {
    super("Community record already exists");
    this.name = "CommunityConflictError";
  }
}

export function isCommunityOwnershipError(error: unknown): boolean {
  return error instanceof CommunityOwnershipError
    || (typeof error === "object" && error !== null && "name" in error && error.name === "CommunityOwnershipError");
}

export function isCommunityConflictError(error: unknown): boolean {
  return error instanceof CommunityConflictError
    || (typeof error === "object" && error !== null && "name" in error && error.name === "CommunityConflictError");
}
