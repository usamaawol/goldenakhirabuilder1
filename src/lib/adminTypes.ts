import type { Timestamp } from "firebase/firestore";

export const FEEDBACK_CATEGORIES = [
  "suggestion",
  "bug",
  "general",
  "question",
  "feature_request",
  "content_correction",
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_STATUSES = ["new", "reviewing", "resolved", "rejected"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export interface FeedbackItem {
  id: string;
  userId: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  status: FeedbackStatus;
  createdAt: Timestamp | null;
  updatedAt?: Timestamp | null;
  adminResponse?: string | null;
}

export interface FeedbackInternalNote {
  id: string;
  feedbackId: string;
  authorId: string;
  note: string;
  createdAt: Timestamp | null;
}

export const CONTENT_TYPES = [
  "tip",
  "qa",
  "lesson",
  "reminder",
  "announcement",
  "quran_study",
  "hadith_study",
  "article",
] as const;
export type EducationalContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_CATEGORIES = [
  "aqidah",
  "quran",
  "hadith",
  "worship",
  "seerah",
  "manners",
  "general",
] as const;
export type EducationalCategory = (typeof CONTENT_CATEGORIES)[number];

export const CONTENT_STATUSES = ["draft", "published", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export interface EducationalContent {
  id: string;
  type: EducationalContentType;
  title: string;
  description: string;
  content: string;
  category: EducationalCategory;
  coverImageUrl: string | null;
  reference: string;
  status: ContentStatus;
  authorId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export const ANNOUNCEMENT_TYPES = ["announcement", "reminder"] as const;
export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number];

export interface Announcement {
  id: string;
  title: string;
  body: string;
  type: AnnouncementType;
  status: Extract<ContentStatus, "draft" | "published" | "archived">;
  authorId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export const ANALYTICS_EVENT_TYPES = [
  "page_view",
  "feature_view",
  "content_view",
  "feedback_submitted",
  "post_created",
  "comment_added",
  "challenge_completion",
  "lesson_completion",
  "quiz_attempt",
] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

export const FEATURE_IDS = [
  "quran",
  "azkar",
  "daily-challenges",
  "prayer-times",
  "community",
  "learning",
  "journal",
  "education",
  "feedback",
  "notifications",
  "profile",
] as const;
export type FeatureId = (typeof FEATURE_IDS)[number];

export interface AnalyticsEvent {
  id: string;
  sessionId: string;
  userId: string | null;
  authState: "authenticated" | "anonymous";
  eventType: AnalyticsEventType;
  path: string;
  featureId: FeatureId | null;
  contentId: string | null;
  timestamp: Timestamp | null;
}

export interface AdminUserSummary {
  uid: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: Timestamp | null;
  photoURL: string | null;
}

export const FEEDBACK_MAX_SUBJECT = 120;
export const FEEDBACK_MAX_MESSAGE = 5000;
export const FEEDBACK_MAX_RESPONSE = 2000;
export const FEEDBACK_MAX_NOTE = 1000;
export const CONTENT_MAX_TITLE = 160;
export const CONTENT_MAX_DESCRIPTION = 300;
export const CONTENT_MAX_BODY = 30000;
export const CONTENT_MAX_REFERENCE = 300;
export const CONTENT_MAX_COVER_URL = 500;
export const ANNOUNCEMENT_MAX_TITLE = 140;
export const ANNOUNCEMENT_MAX_BODY = 1200;
