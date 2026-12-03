export interface DocRefLike {
  path: string;
  collection(name: string): CollectionRefLike;
}

export interface DocSnapLike {
  id?: string;
  exists?: boolean;
  ref: DocRefLike;
  data(): Record<string, unknown> | undefined;
}

export interface QuerySnapshotLike {
  empty: boolean;
  size: number;
  docs: DocSnapLike[];
}

export interface QueryLike {
  where(field: string, opStr: string, value: unknown): QueryLike;
  orderBy?(field: string, directionStr?: "asc" | "desc"): QueryLike;
  startAfter?(snapshot: DocSnapLike): QueryLike;
  limit(limit: number): QueryLike;
  get(): Promise<QuerySnapshotLike>;
}

export interface CollectionRefLike extends QueryLike {
  doc(id: string): DocRefLike;
}

export interface WriteBatchLike {
  delete(ref: DocRefLike): void;
  commit(): Promise<unknown>;
}

export interface TransactionLike {
  get(ref: DocRefLike): Promise<DocSnapLike>;
  update(ref: DocRefLike, data: Record<string, unknown>): void;
}

export interface FirestoreLike {
  collection(name: string): CollectionRefLike;
  collectionGroup(name: string): QueryLike;
  batch(): WriteBatchLike;
  runTransaction?<T>(updateFunction: (transaction: TransactionLike) => Promise<T>): Promise<T>;
}

export interface AuthLike {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<{ uid: string }>;
  deleteUser(uid: string): Promise<void>;
}

export interface DeletionSummary {
  uid: string;
  deletedDocs: number;
  scrubbedPosts: number;
  authDeleted: boolean;
}

const BATCH_LIMIT = 400;

export const USER_ID_DOC_COLLECTIONS = [
  "users",
  "quranProgress",
  "fivePillarsProgress",
  "islamicLearningProgress",
  "islamicLearningGoals",
  "azkarProgress",
  "prayerProgress",
  "streaks",
  "leaderboard",
] as const;

export const USER_ID_FIELD_COLLECTIONS = [
  "quranGoals",
  "quranMemorization",
  "quranBookmarks",
  "quranNotes",
  "journalEntries",
  "islamicQuizAttempts",
  "dailyChallengeCompletions",
  "analyticsEvents",
] as const;

export async function resolveAuthenticatedUid(
  auth: Pick<AuthLike, "verifyIdToken">,
  authorizationHeader?: string,
): Promise<string> {
  if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
    throw new Error("UNAUTHENTICATED: Missing Bearer token");
  }
  const token = authorizationHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new Error("UNAUTHENTICATED: Empty Bearer token");
  }
  const decoded = await auth.verifyIdToken(token, true);
  if (!decoded?.uid) {
    throw new Error("UNAUTHENTICATED: Invalid token UID");
  }
  return decoded.uid;
}

async function deleteQueryInBatches(
  db: FirestoreLike,
  query: QueryLike,
  onBeforeDeleteDoc?: (doc: DocSnapLike) => Promise<number>,
  seenPaths?: Set<string>,
): Promise<number> {
  let deleted = 0;
  while (true) {
    const snap = await query.limit(BATCH_LIMIT).get();
    if (snap.empty || snap.docs.length === 0) break;

    const docsToDelete = seenPaths
      ? snap.docs.filter((d) => !seenPaths.has(d.ref.path))
      : snap.docs;

    if (onBeforeDeleteDoc) {
      for (const d of docsToDelete) {
        deleted += await onBeforeDeleteDoc(d);
      }
    }

    if (docsToDelete.length > 0) {
      const batch = db.batch();
      for (const d of docsToDelete) {
        seenPaths?.add(d.ref.path);
        batch.delete(d.ref);
      }
      await batch.commit();
      deleted += docsToDelete.length;
    }

    if (snap.docs.length < BATCH_LIMIT) break;
  }
  return deleted;
}

async function scrubUserCommentsFromOtherPosts(
  db: FirestoreLike,
  uid: string,
): Promise<number> {
  let scrubbedPosts = 0;
  let cursor: DocSnapLike | undefined;
  const postsCol = db.collection("posts");

  while (true) {
    let q: QueryLike = postsCol.orderBy ? postsCol.orderBy("__name__") : postsCol;
    if (cursor && q.startAfter) {
      q = q.startAfter(cursor);
    }
    const snap = await q.limit(BATCH_LIMIT).get();
    if (snap.empty || snap.docs.length === 0) break;

    for (const postDoc of snap.docs) {
      const data = postDoc.data();
      if (!data || data.authorId === uid || !Array.isArray(data.comments)) continue;
      const hasUserComment = data.comments.some(
        (c) => typeof c === "object" && c !== null && (c as { authorId?: unknown }).authorId === uid,
      );
      if (!hasUserComment) continue;

      if (db.runTransaction) {
        const updated = await db.runTransaction(async (tx) => {
          const fresh = await tx.get(postDoc.ref);
          const freshData = fresh.data();
          if (!freshData || !Array.isArray(freshData.comments)) return false;
          const remaining = freshData.comments.filter(
            (c) => !(typeof c === "object" && c !== null && (c as { authorId?: unknown }).authorId === uid),
          );
          if (remaining.length === freshData.comments.length) return false;
          tx.update(postDoc.ref, { comments: remaining });
          return true;
        });
        if (updated) scrubbedPosts += 1;
      }
    }

    cursor = snap.docs[snap.docs.length - 1];
    if (snap.docs.length < BATCH_LIMIT || !postsCol.orderBy) break;
  }

  return scrubbedPosts;
}

export async function deleteAccountForUid(
  deps: { db: FirestoreLike; auth: Pick<AuthLike, "deleteUser"> },
  uid: string,
): Promise<DeletionSummary> {
  if (!uid || typeof uid !== "string") {
    throw new Error("INVALID_UID");
  }

  const { db, auth } = deps;
  let deletedDocs = 0;

  // 1. User's community posts and their subcollections (comments, likes)
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collection("posts").where("authorId", "==", uid),
    async (postDoc) => {
      let subDeleted = 0;
      subDeleted += await deleteQueryInBatches(db, postDoc.ref.collection("comments"));
      subDeleted += await deleteQueryInBatches(db, postDoc.ref.collection("likes"));
      return subDeleted;
    },
  );

  // 2. Scrub user's comments stored inside other users' posts.comments arrays
  const scrubbedPosts = await scrubUserCommentsFromOtherPosts(db, uid);

  // 3. User's comments and likes in subcollections (collectionGroup)
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collectionGroup("comments").where("authorId", "==", uid),
  );
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collectionGroup("likes").where("userId", "==", uid),
  );

  // 4. Post reports filed by the user
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collection("postReports").where("reporterId", "==", uid),
  );

  // 5. Referral records where user was either referredUserId or referrerUserId
  const seenReferralPaths = new Set<string>();
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collection("referrals").where("referredUserId", "==", uid),
    undefined,
    seenReferralPaths,
  );
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collection("referrals").where("referrerUserId", "==", uid),
    undefined,
    seenReferralPaths,
  );

  // 6. Feedback submissions & internalNotes subcollections
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collection("feedback").where("userId", "==", uid),
    async (feedbackDoc) => deleteQueryInBatches(db, feedbackDoc.ref.collection("internalNotes")),
  );

  // 7. Standard userId-scoped collections
  for (const collectionName of USER_ID_FIELD_COLLECTIONS) {
    deletedDocs += await deleteQueryInBatches(
      db,
      db.collection(collectionName).where("userId", "==", uid),
    );
  }

  // 8. Direct {uid}-keyed documents (including protected /users/{uid})
  const directBatch = db.batch();
  for (const collectionName of USER_ID_DOC_COLLECTIONS) {
    directBatch.delete(db.collection(collectionName).doc(uid));
    deletedDocs += 1;
  }
  await directBatch.commit();

  // 9. Delete Firebase Auth account ONLY after all Firestore cleanup succeeds
  await auth.deleteUser(uid);

  return {
    uid,
    deletedDocs,
    scrubbedPosts,
    authDeleted: true,
  };
}

export const PRODUCTION_ORIGIN = "https://goldenakhirabuilder1.vercel.app";

export function getAllowedCorsOrigins(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const origins = [PRODUCTION_ORIGIN];
  if (env.FUNCTIONS_EMULATOR === "true" && env.DEV_CORS_ORIGIN) {
    origins.push(env.DEV_CORS_ORIGIN.trim());
  }
  return origins;
}

export interface HttpReqLike {
  method: string;
  headers: { authorization?: string };
}

export interface HttpResLike {
  status(code: number): HttpResLike;
  json(body: unknown): void;
}

export async function handleDeleteUserAccountRequest(
  req: HttpReqLike,
  res: HttpResLike,
  deps: {
    auth: AuthLike;
    db: FirestoreLike;
    logError?: (message: string, meta?: unknown) => void;
  },
): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  let uid: string;
  try {
    uid = await resolveAuthenticatedUid(deps.auth, req.headers.authorization);
  } catch (err) {
    deps.logError?.("Unauthorized account deletion attempt", {
      reason: err instanceof Error ? err.message : "unknown",
    });
    res.status(401).json({ ok: false, error: "Unauthorized" });
    return;
  }

  try {
    const summary = await deleteAccountForUid(
      { db: deps.db, auth: deps.auth },
      uid,
    );
    res.status(200).json({ ok: true, ...summary });
  } catch (err) {
    deps.logError?.("Account deletion failed", {
      uid,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({
      ok: false,
      error: "Account deletion failed. Please try again later.",
    });
  }
}
