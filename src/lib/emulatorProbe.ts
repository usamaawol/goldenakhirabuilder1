import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { createReport } from "./communityService";
import type { CommunityReportReason } from "./communityTypes";

/**
 * Test-only probes for emulator browser verification. This module is not imported by
 * the application and is therefore absent from production bundles.
 */

export function emulatorProbeState() {
  return {
    projectId: auth.app.options.projectId,
    uid: auth.currentUser?.uid ?? null,
  };
}

export async function readUser(uid: string): Promise<Record<string, unknown> | null> {
  const snapshot = await getDoc(doc(db, "users", uid));
  return snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : null;
}

export async function findPostIdByContent(content: string): Promise<string | null> {
  const snapshot = await getDocs(collection(db, "posts"));
  const match = snapshot.docs.find((item) => item.data().content === content);
  return match?.id ?? null;
}

export async function readLikes(postId: string): Promise<{ count: number; userIds: string[] }> {
  const snapshot = await getDocs(collection(db, "posts", postId, "likes"));
  return { count: snapshot.docs.length, userIds: snapshot.docs.map((item) => item.id).sort() };
}

export async function readPost(postId: string): Promise<Record<string, unknown> | null> {
  const snapshot = await getDoc(doc(db, "posts", postId));
  return snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : null;
}

export async function readReport(reportId: string): Promise<Record<string, unknown> | null> {
  const snapshot = await getDoc(doc(db, "postReports", reportId));
  return snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : null;
}

export async function attemptDirectPostEdit(postId: string, content: string): Promise<"allowed" | "denied"> {
  try {
    await updateDoc(doc(db, "posts", postId), { content });
    return "allowed";
  } catch {
    return "denied";
  }
}

export async function attemptDirectPostDelete(postId: string): Promise<"allowed" | "denied"> {
  try {
    await deleteDoc(doc(db, "posts", postId));
    return "allowed";
  } catch {
    return "denied";
  }
}

export async function attemptDuplicateLike(postId: string, uid: string): Promise<"allowed" | "denied"> {
  try {
    await setDoc(doc(db, "posts", postId, "likes", uid), {
      postId,
      userId: uid,
      createdAt: serverTimestamp(),
    });
    return "allowed";
  } catch {
    return "denied";
  }
}

export async function attemptStatusChange(reportId: string): Promise<"allowed" | "denied"> {
  try {
    await updateDoc(doc(db, "postReports", reportId), { status: "actioned" });
    return "allowed";
  } catch {
    return "denied";
  }
}

export async function attemptForeignReportRead(reportId: string): Promise<"allowed" | "denied"> {
  try {
    await getDoc(doc(db, "postReports", reportId));
    return "allowed";
  } catch {
    return "denied";
  }
}

export async function serviceCreateReport(
  postId: string,
  reporterId: string,
  reason: CommunityReportReason,
  details: string,
): Promise<void> {
  await createReport(postId, reporterId, reason, details);
}

export async function findFeedbackIdBySubject(subject: string, userId: string): Promise<string | null> {
  const snapshot = await getDocs(query(
    collection(db, "feedback"),
    where("userId", "==", userId),
    where("subject", "==", subject),
  ));
  return snapshot.docs[0]?.id ?? null;
}

export async function readFeedback(feedbackId: string): Promise<Record<string, unknown> | null> {
  const snapshot = await getDoc(doc(db, "feedback", feedbackId));
  return snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : null;
}

export async function countInternalNotes(feedbackId: string): Promise<number> {
  const snapshot = await getDocs(collection(db, "feedback", feedbackId, "internalNotes"));
  return snapshot.docs.length;
}

export async function findContentIdByTitle(title: string): Promise<string | null> {
  const snapshot = await getDocs(query(collection(db, "educationalContent"), where("title", "==", title)));
  return snapshot.docs[0]?.id ?? null;
}

export async function findAnnouncementIdByTitle(title: string): Promise<string | null> {
  const snapshot = await getDocs(query(collection(db, "announcements"), where("title", "==", title)));
  return snapshot.docs[0]?.id ?? null;
}

async function safeRead(collectionName: string, documentId: string): Promise<"allowed" | "denied"> {
  try {
    await getDoc(doc(db, collectionName, documentId));
    return "allowed";
  } catch {
    return "denied";
  }
}

export async function attemptRoleEscalation(): Promise<"allowed" | "denied"> {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid) return "denied";
    await updateDoc(doc(db, "users", uid), { role: "admin" });
    return "allowed";
  } catch {
    return "denied";
  }
}

export function attemptFeedbackRead(feedbackId: string): Promise<"allowed" | "denied"> {
  return safeRead("feedback", feedbackId);
}

export function attemptContentRead(contentId: string): Promise<"allowed" | "denied"> {
  return safeRead("educationalContent", contentId);
}

export function attemptAnnouncementRead(announcementId: string): Promise<"allowed" | "denied"> {
  return safeRead("announcements", announcementId);
}

export function attemptInternalNotesRead(feedbackId: string): Promise<"allowed" | "denied"> {
  return safeRead(`feedback/${feedbackId}/internalNotes`, "n1");
}
