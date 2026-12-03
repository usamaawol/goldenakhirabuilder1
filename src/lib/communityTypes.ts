import type { Timestamp } from "firebase/firestore";

/** Shared limits. The Firestore rules mirror these values. */
export const COMMUNITY_POST_MAX_LENGTH = 500;
export const COMMUNITY_COMMENT_MAX_LENGTH = 300;
export const COMMUNITY_REPORT_DETAILS_MAX_LENGTH = 300;
export const COMMUNITY_MAX_COMMENTS = 300;
export const COMMUNITY_FEED_LIMIT = 20;
export const COMMUNITY_LIKE_LIMIT = 200;
export const COMMUNITY_AUTHOR_MAX_LENGTH = 80;

export const COMMUNITY_REPORT_REASONS = ["spam", "abuse", "inappropriate", "other"] as const;
export type CommunityReportReason = (typeof COMMUNITY_REPORT_REASONS)[number];

/** Resolution states are controlled by rules; clients only ever create `open` reports. */
export type CommunityReportStatus = "open" | "reviewed" | "dismissed" | "actioned";

export interface CommunityComment {
  id: string;
  author: string;
  authorId: string;
  text: string;
  timestamp: Timestamp | string;
}

export interface CommunityPost {
  id: string;
  author: string;
  authorId: string;
  content: string;
  timestamp: Timestamp | null;
  comments: CommunityComment[];
}

/** A like is a document at posts/{postId}/likes/{userId}; counts are derived, never stored. */
export interface CommunityLike {
  postId: string;
  userId: string;
  createdAt: Timestamp | null;
}

export interface CommunityReport {
  id: string;
  postId: string;
  reporterId: string;
  reason: CommunityReportReason;
  details: string;
  status: CommunityReportStatus;
  createdAt: Timestamp | null;
  reviewedBy?: string | null;
  reviewedAt?: Timestamp | null;
  resolution?: string | null;
}

export interface CommunityTimeLabels {
  communityTimeNow: string;
  communityTimeMinutes: string;
  communityTimeHours: string;
  communityTimeDays: string;
}
