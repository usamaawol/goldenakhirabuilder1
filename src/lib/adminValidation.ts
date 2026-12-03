import {
  ANNOUNCEMENT_MAX_BODY,
  ANNOUNCEMENT_MAX_TITLE,
  CONTENT_MAX_BODY,
  CONTENT_MAX_COVER_URL,
  CONTENT_MAX_DESCRIPTION,
  CONTENT_MAX_REFERENCE,
  CONTENT_MAX_TITLE,
  FEEDBACK_MAX_MESSAGE,
  FEEDBACK_MAX_RESPONSE,
  FEEDBACK_MAX_SUBJECT,
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  CONTENT_CATEGORIES,
  CONTENT_STATUSES,
  CONTENT_TYPES,
  ANNOUNCEMENT_TYPES,
  type FeedbackCategory,
  type EducationalContentType,
  type EducationalCategory,
  type ContentStatus,
  type AnnouncementType,
} from "./adminTypes";

export class AdminValidationError extends Error {
  constructor(message = "Invalid admin input") {
    super(message);
    this.name = "AdminValidationError";
  }
}

export function normalizeBoundedText(value: unknown, max: number, required: boolean): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  if (!clean) return required ? null : "";
  return clean.length <= max ? clean : null;
}

export function normalizeOptionalHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const clean = value.trim();
  if (clean.length > CONTENT_MAX_COVER_URL) return null;
  try {
    const url = new URL(clean);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isFeedbackCategory(value: unknown): value is FeedbackCategory {
  return typeof value === "string" && (FEEDBACK_CATEGORIES as readonly string[]).includes(value);
}

export function isFeedbackStatus(value: unknown): value is import("./adminTypes").FeedbackStatus {
  return typeof value === "string" && (FEEDBACK_STATUSES as readonly string[]).includes(value);
}

export function normalizeFeedbackInput(input: {
  category: unknown;
  subject: unknown;
  message: unknown;
}): { category: FeedbackCategory; subject: string; message: string } {
  if (!isFeedbackCategory(input.category)) throw new AdminValidationError("Invalid feedback category");
  const subject = normalizeBoundedText(input.subject, FEEDBACK_MAX_SUBJECT, true);
  const message = normalizeBoundedText(input.message, FEEDBACK_MAX_MESSAGE, true);
  if (!subject || !message) throw new AdminValidationError("Invalid feedback text");
  return { category: input.category, subject, message };
}

export function normalizeResponse(value: unknown): string {
  const clean = normalizeBoundedText(value, FEEDBACK_MAX_RESPONSE, false);
  if (clean === null) throw new AdminValidationError("Invalid admin response");
  return clean;
}

export function normalizeNote(value: unknown): string {
  const clean = normalizeBoundedText(value, 1000, true);
  if (!clean) throw new AdminValidationError("Invalid internal note");
  return clean;
}

export function isContentType(value: unknown): value is EducationalContentType {
  return typeof value === "string" && (CONTENT_TYPES as readonly string[]).includes(value);
}

export function isContentCategory(value: unknown): value is EducationalCategory {
  return typeof value === "string" && (CONTENT_CATEGORIES as readonly string[]).includes(value);
}

export function isContentStatus(value: unknown): value is ContentStatus {
  return typeof value === "string" && (CONTENT_STATUSES as readonly string[]).includes(value);
}

export function isAnnouncementType(value: unknown): value is AnnouncementType {
  return typeof value === "string" && (ANNOUNCEMENT_TYPES as readonly string[]).includes(value);
}

export function normalizeContentInput(input: {
  type: unknown;
  title: unknown;
  description: unknown;
  content: unknown;
  category: unknown;
  coverImageUrl: unknown;
  reference: unknown;
  status: unknown;
}) {
  if (!isContentType(input.type)) throw new AdminValidationError("Invalid content type");
  if (!isContentCategory(input.category)) throw new AdminValidationError("Invalid content category");
  if (!isContentStatus(input.status)) throw new AdminValidationError("Invalid content status");

  const title = normalizeBoundedText(input.title, CONTENT_MAX_TITLE, true);
  const content = normalizeBoundedText(input.content, CONTENT_MAX_BODY, true);
  const description = normalizeBoundedText(input.description, CONTENT_MAX_DESCRIPTION, false);
  const reference = normalizeBoundedText(input.reference, CONTENT_MAX_REFERENCE, false);
  if (!title || !content || description === null || reference === null) {
    throw new AdminValidationError("Invalid content fields");
  }
  if (input.coverImageUrl !== null && input.coverImageUrl !== undefined && input.coverImageUrl !== "") {
    if (normalizeOptionalHttpsUrl(input.coverImageUrl) === null) {
      throw new AdminValidationError("Cover image must be an HTTPS URL");
    }
  }

  return {
    type: input.type,
    title,
    description,
    content,
    category: input.category,
    coverImageUrl: normalizeOptionalHttpsUrl(input.coverImageUrl),
    reference,
    status: input.status,
  };
}

export function normalizeAnnouncementInput(input: {
  title: unknown;
  body: unknown;
  type: unknown;
  status: unknown;
}) {
  if (!isAnnouncementType(input.type)) throw new AdminValidationError("Invalid announcement type");
  if (!isContentStatus(input.status)) throw new AdminValidationError("Invalid announcement status");
  const title = normalizeBoundedText(input.title, ANNOUNCEMENT_MAX_TITLE, true);
  const body = normalizeBoundedText(input.body, ANNOUNCEMENT_MAX_BODY, true);
  if (!title || !body) throw new AdminValidationError("Invalid announcement fields");
  return { title, body, type: input.type, status: input.status };
}
