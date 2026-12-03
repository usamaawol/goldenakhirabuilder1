import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { JOURNAL_CATEGORY_SET } from "./journalCatalog";
import {
  normalizeJournalEntry, normalizeJournalEntries, sortJournalEntries, validateJournalInput,
} from "./journalCalculations";
import { JournalConflictError, JournalOwnershipError } from "./journalErrors";
import type { JournalEntry, JournalInput } from "./journalTypes";

const COLLECTION = "journalEntries";
const DEFAULT_MAX_ENTRIES = 300;

function collectionRef() {
  return collection(db, COLLECTION);
}

/** Reads only documents already filtered to the authenticated UID. */
export async function getJournalEntries(userId: string, max = DEFAULT_MAX_ENTRIES): Promise<JournalEntry[]> {
  const snap = await getDocs(query(collectionRef(), where("userId", "==", userId)));
  const entries = normalizeJournalEntries(
    snap.docs.map((document) => ({ ...document.data(), id: document.id })),
    userId,
  );
  const bounded = Math.max(1, Math.min(500, max));
  return sortJournalEntries(entries, "newest").slice(0, bounded);
}

export async function createJournalEntry(
  userId: string,
  input: JournalInput,
  now: Date = new Date(),
): Promise<JournalEntry> {
  validateJournalInput(input);
  const ref = doc(collectionRef());
  const timestamp = now.toISOString();
  const entry: JournalEntry = {
    id: ref.id,
    userId,
    title: input.title,
    content: input.content,
    category: input.category,
    entryDate: input.entryDate,
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: 1,
  };
  await setDoc(ref, entry);
  return entry;
}

/**
 * Optimistic-concurrency update. The transaction re-reads the document and the
 * stored revision, so two simultaneous edits cannot silently overwrite each
 * other. Firestore rules independently enforce revision + 1 and field ownership.
 */
export async function updateJournalEntry(
  userId: string,
  entryId: string,
  input: JournalInput,
  expectedRevision: number,
  now: Date = new Date(),
): Promise<JournalEntry> {
  validateJournalInput(input);
  if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
    throw new JournalConflictError();
  }

  const ref = doc(db, COLLECTION, entryId);
  const requestedAt = now.toISOString();
  let updated: JournalEntry | undefined;

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new JournalOwnershipError();

    const current = normalizeJournalEntry({ ...snap.data(), id: ref.id }, userId);
    if (!current) throw new JournalOwnershipError();
    if (current.revision !== expectedRevision) throw new JournalConflictError();

    const storedTime = Date.parse(current.updatedAt);
    const nextTime = Number.isFinite(storedTime)
      ? new Date(Math.max(now.getTime(), storedTime + 1)).toISOString()
      : requestedAt;
    const patch = {
      title: input.title,
      content: input.content,
      category: input.category,
      entryDate: input.entryDate,
      updatedAt: nextTime,
      revision: expectedRevision + 1,
    };

    transaction.update(ref, patch);
    updated = { ...current, ...patch };
  });

  if (!updated) throw new JournalConflictError();
  return updated;
}

export async function deleteJournalEntry(userId: string, entryId: string): Promise<void> {
  const ref = doc(db, COLLECTION, entryId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new JournalOwnershipError();
  const entry = normalizeJournalEntry({ ...snap.data(), id: ref.id }, userId);
  if (!entry) throw new JournalOwnershipError();
  await deleteDoc(ref);
}

/** Exported for rule-parity tests in the service test suite. */
export const JOURNAL_ALLOWED_CATEGORIES = [...JOURNAL_CATEGORY_SET];
