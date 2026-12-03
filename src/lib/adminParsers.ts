import { Timestamp } from "firebase/firestore";
import {
  CONTENT_CATEGORIES,
  CONTENT_STATUSES,
  CONTENT_TYPES,
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  ANALYTICS_EVENT_TYPES,
  FEATURE_IDS,
  type AdminUserSummary,
  type AnalyticsEvent,
  type Announcement,
  type EducationalContent,
  type FeedbackItem,
  type FeedbackInternalNote,
} from "./adminTypes";

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function timestampOrNull(value: unknown): Timestamp | null {
  return value instanceof Timestamp ? value : null;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

export function parseFeedback(id: string, value: unknown): FeedbackItem | null {
  const data = record(value);
  if (!data || typeof data.userId !== "string" || typeof data.subject !== "string" ||
      typeof data.message !== "string" || !oneOf(data.category, FEEDBACK_CATEGORIES) ||
      !oneOf(data.status, FEEDBACK_STATUSES)) return null;
  return {
    id,
    userId: data.userId,
    category: data.category,
    subject: data.subject,
    message: data.message,
    status: data.status,
    createdAt: timestampOrNull(data.createdAt),
    updatedAt: timestampOrNull(data.updatedAt),
    adminResponse: typeof data.adminResponse === "string" ? data.adminResponse : null,
  };
}

export function parseInternalNote(id: string, value: unknown): FeedbackInternalNote | null {
  const data = record(value);
  if (!data || typeof data.feedbackId !== "string" || typeof data.authorId !== "string" ||
      typeof data.note !== "string") return null;
  return {
    id,
    feedbackId: data.feedbackId,
    authorId: data.authorId,
    note: data.note,
    createdAt: timestampOrNull(data.createdAt),
  };
}

export function parseEducationalContent(id: string, value: unknown): EducationalContent | null {
  const data = record(value);
  if (!data || typeof data.title !== "string" || typeof data.content !== "string" ||
      typeof data.authorId !== "string" || !oneOf(data.type, CONTENT_TYPES) ||
      !oneOf(data.category, CONTENT_CATEGORIES) || !oneOf(data.status, CONTENT_STATUSES)) return null;
  return {
    id,
    type: data.type,
    title: data.title,
    description: typeof data.description === "string" ? data.description : "",
    content: data.content,
    category: data.category,
    coverImageUrl: typeof data.coverImageUrl === "string" ? data.coverImageUrl : null,
    reference: typeof data.reference === "string" ? data.reference : "",
    status: data.status,
    authorId: data.authorId,
    createdAt: timestampOrNull(data.createdAt),
    updatedAt: timestampOrNull(data.updatedAt),
  };
}

export function parseAnnouncement(id: string, value: unknown): Announcement | null {
  const data = record(value);
  if (!data || typeof data.title !== "string" || typeof data.body !== "string" ||
      typeof data.authorId !== "string" || !oneOf(data.type, ["announcement", "reminder"] as const) ||
      !oneOf(data.status, CONTENT_STATUSES)) return null;
  return {
    id,
    title: data.title,
    body: data.body,
    type: data.type,
    status: data.status,
    authorId: data.authorId,
    createdAt: timestampOrNull(data.createdAt),
    updatedAt: timestampOrNull(data.updatedAt),
  };
}

export function parseAnalyticsEvent(id: string, value: unknown): AnalyticsEvent | null {
  const data = record(value);
  if (!data || typeof data.sessionId !== "string" || !oneOf(data.eventType, ANALYTICS_EVENT_TYPES)) return null;
  const authState = data.authState === "authenticated" ? "authenticated" : "anonymous";
  return {
    id,
    sessionId: data.sessionId,
    userId: typeof data.userId === "string" ? data.userId : null,
    authState,
    eventType: data.eventType,
    path: typeof data.path === "string" ? data.path : "",
    featureId: oneOf(data.featureId, FEATURE_IDS) ? data.featureId : null,
    contentId: typeof data.contentId === "string" ? data.contentId : null,
    timestamp: timestampOrNull(data.timestamp),
  };
}

export function parseAdminUserSummary(uid: string, value: unknown): AdminUserSummary | null {
  const data = record(value);
  if (!data || typeof data.name !== "string" || typeof data.email !== "string" ||
      !oneOf(data.role, ["user", "admin"] as const)) return null;
  return {
    uid,
    name: data.name,
    email: data.email,
    role: data.role,
    createdAt: timestampOrNull(data.createdAt),
    photoURL: typeof data.photoURL === "string" ? data.photoURL : null,
  };
}
