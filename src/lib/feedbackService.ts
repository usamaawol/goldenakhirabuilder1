import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { parseFeedback, parseInternalNote } from "./adminParsers";
import { isFeedbackStatus, normalizeFeedbackInput, normalizeNote, normalizeResponse } from "./adminValidation";
import type { FeedbackInternalNote, FeedbackItem, FeedbackStatus } from "./adminTypes";

const FEEDBACK = "feedback";

function requireUserId(userId: string): string {
  const clean = userId.trim();
  if (!clean) throw new Error("A signed-in user is required");
  return clean;
}

export async function submitFeedback(userId: string, input: {
  category: unknown;
  subject: unknown;
  message: unknown;
}): Promise<string> {
  const clean = normalizeFeedbackInput(input);
  const created = await addDoc(collection(db, FEEDBACK), {
    userId: requireUserId(userId),
    category: clean.category,
    subject: clean.subject,
    message: clean.message,
    status: "new",
    createdAt: serverTimestamp(),
  });
  return created.id;
}

export async function listMyFeedback(userId: string): Promise<FeedbackItem[]> {
  const owner = requireUserId(userId);
  const snapshot = await getDocs(query(collection(db, FEEDBACK), where("userId", "==", owner)));
  return snapshot.docs
    .map((item) => parseFeedback(item.id, item.data()))
    .filter((item): item is FeedbackItem => item !== null)
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function listAllFeedback(): Promise<FeedbackItem[]> {
  const snapshot = await getDocs(collection(db, FEEDBACK));
  return snapshot.docs
    .map((item) => parseFeedback(item.id, item.data()))
    .filter((item): item is FeedbackItem => item !== null)
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function updateFeedbackStatus(feedbackId: string, status: unknown): Promise<void> {
  if (!isFeedbackStatus(status)) throw new Error("Invalid feedback status");
  await updateDoc(doc(db, FEEDBACK, feedbackId), { status: status as FeedbackStatus, updatedAt: serverTimestamp() });
}

export async function updateAdminResponse(feedbackId: string, response: unknown): Promise<void> {
  await updateDoc(doc(db, FEEDBACK, feedbackId), {
    adminResponse: normalizeResponse(response),
    updatedAt: serverTimestamp(),
  });
}

export async function listInternalNotes(feedbackId: string): Promise<FeedbackInternalNote[]> {
  const snapshot = await getDocs(collection(db, FEEDBACK, feedbackId, "internalNotes"));
  return snapshot.docs
    .map((item) => parseInternalNote(item.id, item.data()))
    .filter((item): item is FeedbackInternalNote => item !== null)
    .sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
}

export async function addInternalNote(
  feedbackId: string,
  authorId: string,
  note: unknown,
): Promise<void> {
  await addDoc(collection(db, FEEDBACK, feedbackId, "internalNotes"), {
    feedbackId,
    authorId: requireUserId(authorId),
    note: normalizeNote(note),
    createdAt: serverTimestamp(),
  });
}

export async function getFeedback(feedbackId: string): Promise<FeedbackItem | null> {
  const snapshot = await getDoc(doc(db, FEEDBACK, feedbackId));
  return snapshot.exists() ? parseFeedback(snapshot.id, snapshot.data()) : null;
}
