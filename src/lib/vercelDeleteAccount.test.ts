import { describe, expect, it, vi } from "vitest";
import {
  getAllowedVercelCorsOrigins,
  handleVercelDeleteAccount,
  parseServiceAccountJson,
  PRODUCTION_ORIGIN,
  type DocSnapLike,
  type FirestoreLike,
  type QueryLike,
  type VercelResponseLike,
} from "../../api/delete-account";

function createResponseRecorder() {
  let statusCode = 200;
  let jsonBody: unknown = null;
  const headers: Record<string, string> = {};
  let ended = false;

  const res: VercelResponseLike = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      jsonBody = body;
    },
    end() {
      ended = true;
    },
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
  };

  return {
    res,
    get statusCode() {
      return statusCode;
    },
    get jsonBody() {
      return jsonBody;
    },
    get headers() {
      return headers;
    },
    get ended() {
      return ended;
    },
  };
}

function createPaginatedMockDb(totalNotes = 0, failOnFirstCommit = false) {
  let commitCount = 0;
  const deletedPaths: string[] = [];
  const notes = Array.from({ length: totalNotes }, (_, idx) => ({
    id: `note-${idx}`,
    userId: "uid-1",
  }));

  const makeDocRef = (colPath: string, id: string) => ({
    path: `${colPath}/${id}`,
    collection(subName: string) {
      return {
        ...makeQuery(`${colPath}/${id}/${subName}`),
        doc(subId: string) {
          return makeDocRef(`${colPath}/${id}/${subName}`, subId);
        },
      };
    },
  });

  const makeQuery = (colName: string, filters: Array<{ field: string; value: unknown }> = []): QueryLike => {
    let lim = 400;
    return {
      where(field, _op, value) {
        return makeQuery(colName, [...filters, { field, value }]);
      },
      orderBy() {
        return this;
      },
      startAfter() {
        return this;
      },
      limit(n: number) {
        lim = n;
        return this;
      },
      async get() {
        if (colName === "quranNotes") {
          const matching = notes
            .filter((n) => filters.every((f) => (n as Record<string, unknown>)[f.field] === f.value))
            .slice(0, lim);
          const docs: DocSnapLike[] = matching.map((n) => ({
            id: n.id,
            exists: true,
            ref: makeDocRef("quranNotes", n.id),
            data: () => ({ ...n }),
          }));
          return { empty: docs.length === 0, size: docs.length, docs };
        }
        return { empty: true, size: 0, docs: [] };
      },
    };
  };

  const db: FirestoreLike = {
    collection(name) {
      return {
        ...makeQuery(name),
        doc(id: string) {
          return makeDocRef(name, id);
        },
      };
    },
    collectionGroup(name) {
      return makeQuery(`group:${name}`);
    },
    batch() {
      const refs: string[] = [];
      return {
        delete(ref) {
          refs.push(ref.path);
        },
        async commit() {
          commitCount += 1;
          if (failOnFirstCommit && commitCount === 1) {
            throw new Error("Transient Firestore failure");
          }
          for (const p of refs) {
            if (p.startsWith("quranNotes/")) {
              const id = p.split("/")[1];
              const idx = notes.findIndex((n) => n.id === id);
              if (idx >= 0) notes.splice(idx, 1);
            }
          }
          deletedPaths.push(...refs);
        },
      };
    },
  };

  return { db, deletedPaths, remainingNotes: () => notes.length };
}

describe("Vercel /api/delete-account handler", () => {
  it("enforces CORS to production origin only in production and supports OPTIONS preflight", async () => {
    expect(getAllowedVercelCorsOrigins({ VERCEL_ENV: "production", DEV_CORS_ORIGIN: "http://localhost:5173" })).toEqual([
      PRODUCTION_ORIGIN,
    ]);
    expect(getAllowedVercelCorsOrigins({ VERCEL_ENV: "development", DEV_CORS_ORIGIN: "http://localhost:5173" })).toEqual([
      PRODUCTION_ORIGIN,
      "http://localhost:5173",
    ]);

    const recAllowed = createResponseRecorder();
    await handleVercelDeleteAccount(
      { method: "OPTIONS", headers: { origin: PRODUCTION_ORIGIN } },
      recAllowed.res,
      { getAdminClients: vi.fn(), env: { VERCEL_ENV: "production" } },
    );
    expect(recAllowed.statusCode).toBe(204);
    expect(recAllowed.ended).toBe(true);
    expect(recAllowed.headers["access-control-allow-origin"]).toBe(PRODUCTION_ORIGIN);

    const recDisallowed = createResponseRecorder();
    await handleVercelDeleteAccount(
      { method: "POST", headers: { origin: "https://evil.example.com" } },
      recDisallowed.res,
      { getAdminClients: vi.fn(), env: { VERCEL_ENV: "production" } },
    );
    expect(recDisallowed.statusCode).toBe(403);
    expect(recDisallowed.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("rejects unsupported HTTP methods with 405", async () => {
    const rec = createResponseRecorder();
    await handleVercelDeleteAccount(
      { method: "GET", headers: { origin: PRODUCTION_ORIGIN } },
      rec.res,
      { getAdminClients: vi.fn(), env: { VERCEL_ENV: "production" } },
    );
    expect(rec.statusCode).toBe(405);
    expect(rec.jsonBody).toEqual({ ok: false, error: "Method not allowed" });
  });

  it("rejects missing, invalid, expired, and revoked Firebase ID tokens with 401", async () => {
    for (const errMsg of ["auth/argument-error", "auth/id-token-expired", "auth/id-token-revoked"]) {
      const rec = createResponseRecorder();
      const deleteUser = vi.fn();
      const { db } = createPaginatedMockDb();

      await handleVercelDeleteAccount(
        {
          method: "POST",
          headers: { origin: PRODUCTION_ORIGIN, authorization: "Bearer bad-token" },
        },
        rec.res,
        {
          getAdminClients: async () => ({
            auth: {
              verifyIdToken: vi.fn().mockRejectedValue(new Error(errMsg)),
              deleteUser,
            },
            db,
          }),
          env: { VERCEL_ENV: "production" },
          logError: vi.fn(),
        },
      );

      expect(rec.statusCode).toBe(401);
      expect(rec.jsonBody).toEqual({ ok: false, error: "Unauthorized" });
      expect(deleteUser).not.toHaveBeenCalled();
    }
  });

  it("rejects attempts to supply another UID in the request body with 403", async () => {
    const rec = createResponseRecorder();
    const deleteUser = vi.fn();
    const { db } = createPaginatedMockDb();

    await handleVercelDeleteAccount(
      {
        method: "POST",
        headers: { origin: PRODUCTION_ORIGIN, authorization: "Bearer valid-token" },
        body: { uid: "other-victim-uid" },
      },
      rec.res,
      {
        getAdminClients: async () => ({
          auth: {
            verifyIdToken: vi.fn().mockResolvedValue({ uid: "uid-1" }),
            deleteUser,
          },
          db,
        }),
        env: { VERCEL_ENV: "production" },
        logError: vi.fn(),
      },
    );

    expect(rec.statusCode).toBe(403);
    expect(rec.jsonBody).toEqual({ ok: false, error: "Forbidden" });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("paginates >400 documents, supports safe retry after failure, and deletes Auth only after cleanup", async () => {
    // First attempt fails mid-way -> Auth must NOT be deleted
    const first = createPaginatedMockDb(450, true);
    const deleteUserFirst = vi.fn().mockResolvedValue(undefined);
    const logError = vi.fn();
    const recFail = createResponseRecorder();

    await handleVercelDeleteAccount(
      {
        method: "POST",
        headers: { origin: PRODUCTION_ORIGIN, authorization: "Bearer valid-token" },
      },
      recFail.res,
      {
        getAdminClients: async () => ({
          auth: {
            verifyIdToken: vi.fn().mockResolvedValue({ uid: "uid-1" }),
            deleteUser: deleteUserFirst,
          },
          db: first.db,
        }),
        env: { VERCEL_ENV: "production" },
        logError,
      },
    );

    expect(recFail.statusCode).toBe(500);
    expect(recFail.jsonBody).toEqual({
      ok: false,
      error: "Account deletion failed. Please try again later.",
    });
    expect(JSON.stringify(recFail.jsonBody)).not.toContain("Transient Firestore failure");
    expect(deleteUserFirst).not.toHaveBeenCalled();

    // Retry succeeds across 2 batches (400 + 50) -> Auth deleted at end
    const retry = createPaginatedMockDb(450, false);
    const deleteUserRetry = vi.fn().mockResolvedValue(undefined);
    const recOk = createResponseRecorder();

    await handleVercelDeleteAccount(
      {
        method: "POST",
        headers: { origin: PRODUCTION_ORIGIN, authorization: "Bearer valid-token" },
      },
      recOk.res,
      {
        getAdminClients: async () => ({
          auth: {
            verifyIdToken: vi.fn().mockResolvedValue({ uid: "uid-1" }),
            deleteUser: deleteUserRetry,
          },
          db: retry.db,
        }),
        env: { VERCEL_ENV: "production" },
      },
    );

    expect(recOk.statusCode).toBe(200);
    expect(retry.remainingNotes()).toBe(0);
    expect(deleteUserRetry).toHaveBeenCalledTimes(1);
    expect(deleteUserRetry).toHaveBeenCalledWith("uid-1");
    expect(recOk.jsonBody).toMatchObject({ ok: true, uid: "uid-1", authDeleted: true });
  });

  it("returns 401 when Authorization header is missing before initializing Admin SDK", async () => {
    const rec = createResponseRecorder();
    const getAdminClients = vi.fn().mockRejectedValue(new Error("SERVER_CONFIG_MISSING"));

    await handleVercelDeleteAccount(
      { method: "POST", headers: { origin: PRODUCTION_ORIGIN } },
      rec.res,
      { getAdminClients, env: { VERCEL_ENV: "production" }, logError: vi.fn() },
    );

    expect(rec.statusCode).toBe(401);
    expect(rec.jsonBody).toEqual({ ok: false, error: "Unauthorized" });
    expect(getAdminClients).not.toHaveBeenCalled();
  });

  it("validates FIREBASE_SERVICE_ACCOUNT_JSON across multiline, BOM, and escaped formats without leaking secrets", () => {
    expect(() => parseServiceAccountJson(undefined)).toThrow("SERVER_CONFIG_MISSING");
    expect(() => parseServiceAccountJson("{bad-secret-value")).toThrow(/SERVER_CONFIG_INVALID_JSON/);
    try {
      parseServiceAccountJson("{bad-secret-value");
    } catch (e) {
      expect(String(e)).not.toContain("bad-secret-value");
    }

    // Standard JSON
    const parsed = parseServiceAccountJson(
      JSON.stringify({
        project_id: "faithapp-e701c",
        client_email: "svc@faithapp-e701c.iam.gserviceaccount.com",
        private_key: "line1\\nline2",
      }),
    );
    expect(parsed.private_key).toBe("line1\nline2");

    // Pretty-printed JSON with BOM and literal newline inside private_key
    const multilineRaw = `\uFEFF{\n  "project_id": "faithapp-e701c",\n  "client_email": "svc@faithapp-e701c.iam.gserviceaccount.com",\n  "private_key": "line1\nline2"\n}`;
    const parsedMultiline = parseServiceAccountJson(multilineRaw);
    expect(parsedMultiline.private_key).toBe("line1\nline2");

    // Double-escaped JSON
    const doubleEscaped = `{\\"project_id\\":\\"faithapp-e701c\\",\\"client_email\\":\\"svc@faithapp-e701c.iam.gserviceaccount.com\\",\\"private_key\\":\\"line1\\\\nline2\\"}`;
    const parsedEscaped = parseServiceAccountJson(doubleEscaped);
    expect(parsedEscaped.private_key).toBe("line1\nline2");
  });
});
