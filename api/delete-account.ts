import {
  deleteAccountForUid,
  PRODUCTION_ORIGIN,
  resolveAuthenticatedUid,
  type AuthLike,
  type FirestoreLike,
} from "../functions/src/accountDeletion";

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

export function parseServiceAccountJson(rawJson: string | undefined): ServiceAccountConfig {
  if (!rawJson || !rawJson.trim()) {
    throw new Error("SERVER_CONFIG_MISSING");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("SERVER_CONFIG_INVALID");
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as Partial<ServiceAccountConfig>).project_id !== "string" ||
    typeof (parsed as Partial<ServiceAccountConfig>).client_email !== "string" ||
    typeof (parsed as Partial<ServiceAccountConfig>).private_key !== "string"
  ) {
    throw new Error("SERVER_CONFIG_INVALID");
  }
  const config = parsed as ServiceAccountConfig;
  if (!config.project_id || !config.client_email || !config.private_key) {
    throw new Error("SERVER_CONFIG_INVALID");
  }
  return {
    ...config,
    private_key: config.private_key.replace(/\\n/g, "\n"),
  };
}

async function createFirebaseAdminClients(): Promise<{
  auth: AuthLike;
  db: FirestoreLike;
}> {
  const serviceAccount = parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  const appModName = "firebase-admin/app";
  const authModName = "firebase-admin/auth";
  const firestoreModName = "firebase-admin/firestore";
  const { cert, getApp, getApps, initializeApp } = await import(/* @vite-ignore */ appModName);
  const { getAuth } = await import(/* @vite-ignore */ authModName);
  const { getFirestore } = await import(/* @vite-ignore */ firestoreModName);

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
    const authHeader = getHeaderValue(req.headers, "authorization");
    uid = await resolveAuthenticatedUid(clients.auth, authHeader);
  } catch (err) {
    deps.logError?.("Unauthorized account deletion attempt", {
      reason: err instanceof Error ? err.message : "unknown",
    });
    res.status(401).json({ ok: false, error: "Unauthorized" });
    return;
  }

  // Never trust a client-supplied UID; reject requests attempting to target another UID.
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
