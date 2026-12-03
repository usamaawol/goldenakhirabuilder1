import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit as firestoreLimit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { Timestamp } from "firebase/firestore";
import { db } from "./firebase";
import { parseAdminUserSummary, parseAnalyticsEvent, parseAnnouncement, parseEducationalContent } from "./adminParsers";
import { isContentStatus, normalizeAnnouncementInput } from "./adminValidation";
import { deletePost } from "./communityService";
import { parsePost } from "./communityValidation";
import type { CommunityPost, CommunityReport, CommunityReportStatus } from "./communityTypes";
import type {
  AdminUserSummary,
  AnalyticsEvent,
  Announcement,
  ContentStatus,
  EducationalContent,
} from "./adminTypes";

const MAX_USERS = 500;
const MAX_EVENTS = 2000;
const MAX_REPORTS = 300;
const MAX_POSTS = 200;
const MAX_ANNOUNCEMENTS = 200;

function timestampOrNull(value: unknown): Timestamp | null {
  return value instanceof Timestamp ? value : null;
}

function parseReport(id: string, value: unknown): CommunityReport | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (
    typeof data.postId !== "string" || typeof data.reporterId !== "string" ||
    typeof data.reason !== "string" || typeof data.details !== "string" ||
    typeof data.status !== "string"
  ) return null;
  return {
    id,
    postId: data.postId,
    reporterId: data.reporterId,
    reason: data.reason as CommunityReport["reason"],
    details: data.details,
    status: data.status as CommunityReportStatus,
    createdAt: timestampOrNull(data.createdAt),
    reviewedBy: typeof data.reviewedBy === "string" ? data.reviewedBy : null,
    reviewedAt: timestampOrNull(data.reviewedAt),
    resolution: typeof data.resolution === "string" ? data.resolution : null,
  };
}

export async function listAdminUsers(): Promise<AdminUserSummary[]> {
  const snapshot = await getDocs(query(collection(db, "users"), firestoreLimit(MAX_USERS)));
  return snapshot.docs
    .map((item) => parseAdminUserSummary(item.id, item.data()))
    .filter((item): item is AdminUserSummary => item !== null);
}

export async function listUserSasScores(): Promise<Map<string, number>> {
  const snapshot = await getDocs(query(collection(db, "quranProgress"), firestoreLimit(MAX_USERS)));
  const map = new Map<string, number>();
  for (const item of snapshot.docs) {
    const raw = item.data()?.sasPoints;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      map.set(item.id, raw);
    }
  }
  return map;
}

export async function listAnalyticsEvents(): Promise<AnalyticsEvent[]> {
  const snapshot = await getDocs(query(collection(db, "analyticsEvents"), firestoreLimit(MAX_EVENTS)));
  return snapshot.docs
    .map((item) => parseAnalyticsEvent(item.id, item.data()))
    .filter((item): item is AnalyticsEvent => item !== null);
}

export async function listReports(): Promise<CommunityReport[]> {
  const snapshot = await getDocs(query(collection(db, "postReports"), firestoreLimit(MAX_REPORTS)));
  return snapshot.docs
    .map((item) => parseReport(item.id, item.data()))
    .filter((item): item is CommunityReport => item !== null)
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function listPostsForModeration(): Promise<CommunityPost[]> {
  const snapshot = await getDocs(query(collection(db, "posts"), firestoreLimit(MAX_POSTS)));
  return snapshot.docs
    .map((item) => parsePost(item.id, item.data()))
    .filter((item): item is CommunityPost => item !== null);
}

export async function moderateReport(
  reportId: string,
  status: CommunityReportStatus,
  reviewerId: string,
  resolution: string,
): Promise<void> {
  if (!["open", "reviewed", "dismissed", "actioned"].includes(status)) {
    throw new Error("Invalid report status");
  }
  const cleanResolution = resolution.trim().slice(0, 300);
  await updateDoc(doc(db, "postReports", reportId), {
    status,
    reviewedBy: reviewerId,
    reviewedAt: serverTimestamp(),
    resolution: cleanResolution,
  });
}

export async function removeReportedPost(adminId: string, postId: string): Promise<void> {
  await deletePost(adminId, postId, true);
}

export async function listAnnouncements(): Promise<Announcement[]> {
  const snapshot = await getDocs(query(collection(db, "announcements"), firestoreLimit(MAX_ANNOUNCEMENTS)));
  return snapshot.docs
    .map((item) => parseAnnouncement(item.id, item.data()))
    .filter((item): item is Announcement => item !== null)
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function listPublishedAnnouncements(): Promise<Announcement[]> {
  // The rules authorize collection reads only for published documents, so the
  // status constraint must be part of the query for non-admin visitors.
  const snapshot = await getDocs(query(
    collection(db, "announcements"),
    where("status", "==", "published"),
    firestoreLimit(MAX_ANNOUNCEMENTS),
  ));
  return snapshot.docs
    .map((item) => parseAnnouncement(item.id, item.data()))
    .filter((item): item is Announcement => item !== null)
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function getAnnouncement(announcementId: string): Promise<Announcement | null> {
  const snapshot = await getDoc(doc(db, "announcements", announcementId));
  return snapshot.exists() ? parseAnnouncement(snapshot.id, snapshot.data()) : null;
}

export async function saveAnnouncement(
  authorId: string,
  input: Parameters<typeof normalizeAnnouncementInput>[0],
  announcementId?: string,
): Promise<string> {
  const clean = normalizeAnnouncementInput(input);
  const payload = { ...clean, updatedAt: serverTimestamp() };
  if (announcementId) {
    await updateDoc(doc(db, "announcements", announcementId), payload);
    return announcementId;
  }
  const created = await addDoc(collection(db, "announcements"), {
    ...payload,
    authorId: authorId.trim(),
    createdAt: serverTimestamp(),
  });
  return created.id;
}

export async function setAnnouncementStatus(announcementId: string, status: unknown): Promise<void> {
  if (!isContentStatus(status)) throw new Error("Invalid announcement status");
  await updateDoc(doc(db, "announcements", announcementId), {
    status: status as ContentStatus,
    updatedAt: serverTimestamp(),
  });
}
