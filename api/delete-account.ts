import { createRequire } from "node:module";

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

export interface VercelRequestLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface VercelResponseLike {
  status(code: number): VercelResponseLike;
  json(body: unknown): void;
  end?(body?: string): void;
  setHeader(name: string, value: string): void;
}

export interface ServiceAccountConfig {
  project_id: string;
  client_email: string;
  private_key: string;
}

export interface DeletionRuntimeDeps {
  getAdminClients: () => Promise<{ auth: AuthLike; db: FirestoreLike }>;
  env?: Record<string, string | undefined>;
  logError?: (message: string, meta?: unknown) => void;
}

export const PRODUCTION_ORIGIN = "https://goldenakhirabuilder1.vercel.app";

const BATCH_LIMIT = 400;

const USER_ID_DOC_COLLECTIONS = [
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

const USER_ID_FIELD_COLLECTIONS = [
  "quranGoals",
  "quranMemorization",
  "quranBookmarks",
  "quranNotes",
  "journalEntries",
  "islamicQuizAttempts",
  "dailyChallengeCompletions",
  "analyticsEvents",
] as const;

export function getAllowedVercelCorsOrigins(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const origins = [PRODUCTION_ORIGIN];
  const isProd = env.VERCEL_ENV === "production" || env.NODE_ENV === "production";
  if (!isProd && env.DEV_CORS_ORIGIN) {
    origins.push(env.DEV_CORS_ORIGIN.trim());
  }
  return origins;
}

function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined {
  const direct = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(direct)) return direct[0];
  return direct;
}

function escapeNewlinesInsideJsonStrings(input: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString && ch === "\r") {
      continue;
    }
    if (inString && ch === "\n") {
      out += "\\n";
      continue;
    }
    out += ch;
  }
  return out;
}

function tryParseJsonCandidate(candidate: string): { ok: true; value: unknown } | { ok: false; error: unknown } {
  try {
    return { ok: true, value: JSON.parse(candidate) };
  } catch (err) {
    return { ok: false, error: err };
  }
}

function formatSafeParseDiagnostics(rawJson: string, candidate: string, err: unknown): string {
  const rawMsg = err instanceof Error ? err.message : "unknown";
  // Strip any quoted token/snippet from V8 SyntaxError messages so no secret characters ever appear in logs
  const sanitizedMsg = rawMsg
    .replace(/,\s*"[^"]*"\s*is not valid JSON/gi, "")
    .replace(/'[^']*'/g, "<token>")
    .replace(/"[^"]*"/g, "<snippet>");
  const posMatch = rawMsg.match(/position\s+(\d+)/i);
  const lineColMatch = rawMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  const posInfo = posMatch ? `pos=${posMatch[1]}` : "pos=?";
  const lcInfo = lineColMatch ? `line=${lineColMatch[1]},col=${lineColMatch[2]}` : "line=?,col=?";
  const hasBom = rawJson.charCodeAt(0) === 0xfeff;
  const firstCode = candidate.length > 0 ? candidate.charCodeAt(0) : -1;
  const lastCode = candidate.length > 0 ? candidate.charCodeAt(candidate.length - 1) : -1;
  return `SERVER_CONFIG_INVALID_JSON(${sanitizedMsg};${posInfo};${lcInfo};len=${candidate.length};first=${firstCode};last=${lastCode};bom=${hasBom})`;
}

export function parseServiceAccountJson(rawJson: string | undefined): ServiceAccountConfig {
  if (!rawJson || !rawJson.trim()) {
    throw new Error("SERVER_CONFIG_MISSING");
  }
  let candidate = rawJson.replace(/^\uFEFF/, "").trim();
  if (
    (candidate.startsWith("'") && candidate.endsWith("'")) ||
    (candidate.startsWith('"') && candidate.endsWith('"'))
  ) {
    const unwrapped = candidate.slice(1, -1).trim();
    if (unwrapped.startsWith("{") || unwrapped.startsWith("{\\")) {
      candidate = unwrapped;
    }
  }

  let result = tryParseJsonCandidate(candidate);
  if (!result.ok) {
    // 1. Escape literal newlines only inside JSON string literals (preserves outer JSON formatting)
    const fixedStrings = escapeNewlinesInsideJsonStrings(candidate);
    result = tryParseJsonCandidate(fixedStrings);
  }
  if (!result.ok && candidate.includes('\\"')) {
    // 2. Handle double-escaped JSON strings (e.g. {\"type\":\"service_account\",...})
    const unescaped = candidate.replace(/\\"/g, '"').replace(/\\\\n/g, "\\n");
    result = tryParseJsonCandidate(escapeNewlinesInsideJsonStrings(unescaped));
  }
  if (!result.ok && !candidate.startsWith("{") && /^[A-Za-z0-9+/=\r\n]+$/.test(candidate)) {
    // 3. Handle base64-encoded service account JSON
    try {
      const decoded = Buffer.from(candidate.replace(/[\r\n]/g, ""), "base64").toString("utf8").trim();
      if (decoded.startsWith("{")) {
        result = tryParseJsonCandidate(escapeNewlinesInsideJsonStrings(decoded));
      }
    } catch {
      // Fall through to safe diagnostics error
    }
  }

  if (result.ok === false) {
    throw new Error(formatSafeParseDiagnostics(rawJson, candidate, (result as { error?: unknown }).error));
  }

  const parsed = result.value;
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("SERVER_CONFIG_INVALID_OBJECT");
  }
  const obj = parsed as Partial<ServiceAccountConfig>;
  if (typeof obj.project_id !== "string" || !obj.project_id) {
    throw new Error("SERVER_CONFIG_MISSING_PROJECT_ID");
  }
  if (obj.project_id !== "faithapp-e701c") {
    throw new Error("SERVER_CONFIG_WRONG_PROJECT");
  }
  if (typeof obj.client_email !== "string" || !obj.client_email) {
    throw new Error("SERVER_CONFIG_MISSING_CLIENT_EMAIL");
  }
  if (typeof obj.private_key !== "string" || !obj.private_key) {
    throw new Error("SERVER_CONFIG_MISSING_PRIVATE_KEY");
  }
  return {
    project_id: obj.project_id,
    client_email: obj.client_email,
    private_key: obj.private_key.replace(/\\n/g, "\n"),
  };
}

async function resolveAuthenticatedUid(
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

async function deleteAccountForUid(
  deps: { db: FirestoreLike; auth: Pick<AuthLike, "deleteUser"> },
  uid: string,
): Promise<DeletionSummary> {
  if (!uid || typeof uid !== "string") {
    throw new Error("INVALID_UID");
  }

  const { db, auth } = deps;
  let deletedDocs = 0;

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

  const scrubbedPosts = await scrubUserCommentsFromOtherPosts(db, uid);

  deletedDocs += await deleteQueryInBatches(
    db,
    db.collectionGroup("comments").where("authorId", "==", uid),
  );
  deletedDocs += await deleteQueryInBatches(
    db,
    db.collectionGroup("likes").where("userId", "==", uid),
  );

  deletedDocs += await deleteQueryInBatches(
    db,
    db.collection("postReports").where("reporterId", "==", uid),
  );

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

  deletedDocs += await deleteQueryInBatches(
    db,
    db.collection("feedback").where("userId", "==", uid),
    async (feedbackDoc) => deleteQueryInBatches(db, feedbackDoc.ref.collection("internalNotes")),
  );

  for (const collectionName of USER_ID_FIELD_COLLECTIONS) {
    deletedDocs += await deleteQueryInBatches(
      db,
      db.collection(collectionName).where("userId", "==", uid),
    );
  }

  const directBatch = db.batch();
  for (const collectionName of USER_ID_DOC_COLLECTIONS) {
    directBatch.delete(db.collection(collectionName).doc(uid));
    deletedDocs += 1;
  }
  await directBatch.commit();

  await auth.deleteUser(uid);

  return {
    uid,
    deletedDocs,
    scrubbedPosts,
    authDeleted: true,
  };
}

async function createFirebaseAdminClients(): Promise<{
  auth: AuthLike;
  db: FirestoreLike;
}> {
  const serviceAccount = parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  const require = createRequire(import.meta.url);
  const { cert, getApp, getApps, initializeApp } = require("firebase-admin/app");
  const { getAuth } = require("firebase-admin/auth");
  const { getFirestore } = require("firebase-admin/firestore");

  const app = getApps().length
    ? getApp()
    : initializeApp({
        credential: cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key,
        }),
      });

  return {
    auth: getAuth(app) as unknown as AuthLike,
    db: getFirestore(app) as unknown as FirestoreLike,
  };
}

export async function handleVercelDeleteAccount(
  req: VercelRequestLike,
  res: VercelResponseLike,
  deps: DeletionRuntimeDeps = {
    getAdminClients: createFirebaseAdminClients,
    env: process.env,
    logError: (msg, meta) => console.error(msg, meta),
  },
): Promise<void> {
  const env = deps.env ?? process.env;
  const allowedOrigins = getAllowedVercelCorsOrigins(env);
  const requestOrigin = getHeaderValue(req.headers, "origin");

  res.setHeader("Vary", "Origin");
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
      res.status(403).json({ ok: false, error: "Forbidden origin" });
      return;
    }
    res.status(204);
    res.end?.();
    return;
  }

  if (requestOrigin && !allowedOrigins.includes(requestOrigin)) {
    res.status(403).json({ ok: false, error: "Forbidden origin" });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  const authHeader = getHeaderValue(req.headers, "authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ") || !authHeader.slice("Bearer ".length).trim()) {
    deps.logError?.("Unauthorized account deletion attempt", {
      reason: "missing-bearer-token",
    });
    res.status(401).json({ ok: false, error: "Unauthorized" });
    return;
  }

  let clients: { auth: AuthLike; db: FirestoreLike };
  try {
    clients = await deps.getAdminClients();
  } catch (err) {
    deps.logError?.("Account deletion backend configuration error", {
      code: err instanceof Error ? err.message : "unknown",
    });
    res.status(500).json({
      ok: false,
      error: "Account deletion service is temporarily unavailable.",
    });
    return;
  }

  let uid: string;
  try {
    uid = await resolveAuthenticatedUid(clients.auth, authHeader);
  } catch (err) {
    deps.logError?.("Unauthorized account deletion attempt", {
      reason: err instanceof Error ? err.message : "unknown",
    });
    res.status(401).json({ ok: false, error: "Unauthorized" });
    return;
  }

  if (typeof req.body === "object" && req.body !== null) {
    const body = req.body as { uid?: unknown; userId?: unknown };
    const suppliedUid =
      typeof body.uid === "string"
        ? body.uid
        : typeof body.userId === "string"
          ? body.userId
          : null;
    if (suppliedUid && suppliedUid !== uid) {
      deps.logError?.("Rejected mismatched UID in account deletion payload", {
        verifiedUid: uid,
      });
      res.status(403).json({ ok: false, error: "Forbidden" });
      return;
    }
  }

  try {
    const summary = await deleteAccountForUid(
      { db: clients.db, auth: clients.auth },
      uid,
    );
    res.status(200).json({
      ok: true,
      uid: summary.uid,
      deletedDocs: summary.deletedDocs,
      scrubbedPosts: summary.scrubbedPosts,
      authDeleted: summary.authDeleted,
    });
  } catch (err) {
    deps.logError?.("Account deletion execution failed", {
      uid,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({
      ok: false,
      error: "Account deletion failed. Please try again later.",
    });
  }
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike,
): Promise<void> {
  await handleVercelDeleteAccount(req, res);
}
