import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  deleteAccountForUid,
  getAllowedCorsOrigins,
  handleDeleteUserAccountRequest,
  PRODUCTION_ORIGIN,
  resolveAuthenticatedUid,
  USER_ID_DOC_COLLECTIONS,
  USER_ID_FIELD_COLLECTIONS,
  type DocSnapLike,
  type FirestoreLike,
  type QueryLike,
} from "../../functions/src/accountDeletion";

function createMockDb(options: {
  failBatchCommit?: boolean;
  posts?: Array<{ id: string; data: Record<string, unknown> }>;
  referrals?: Array<{ id: string; data: Record<string, unknown> }>;
} = {}) {
  const deletedPaths: string[] = [];
  const updatedDocs: Array<{ path: string; data: Record<string, unknown> }> = [];
  const queriedFilters: Array<{ collection: string; field: string; value: unknown }> = [];
  const postsState = new Map(
    (options.posts ?? []).map((p) => [`posts/${p.id}`, { ...p.data }]),
  );
  const referralsState = new Map(
    (options.referrals ?? []).map((r) => [`referrals/${r.id}`, { ...r.data }]),
  );

  const makeSnap = (docs: DocSnapLike[]) => ({
    empty: docs.length === 0,
    size: docs.length,
    docs,
  });

  const makeDocRef = (colPath: string, id: string) => ({
    path: `${colPath}/${id}`,
    collection(subName: string) {
      return {
        ...makeCollectionQuery(`${colPath}/${id}/${subName}`),
        doc(subId: string) {
          return makeDocRef(`${colPath}/${id}/${subName}`, subId);
        },
      };
    },
  });

  const makeCollectionQuery = (colName: string, filters: Array<{ field: string; value: unknown }> = []): QueryLike => ({
    where(field, _op, value) {
      queriedFilters.push({ collection: colName, field, value });
      return makeCollectionQuery(colName, [...filters, { field, value }]);
    },
    orderBy() {
      return makeCollectionQuery(colName, filters);
    },
    startAfter() {
      return makeCollectionQuery(colName, filters);
    },
    limit() {
      return makeCollectionQuery(colName, filters);
    },
    async get() {
      if (colName === "posts") {
        const docs: DocSnapLike[] = [];
        for (const [docPath, data] of postsState.entries()) {
          const matches = filters.every((f) => data[f.field] === f.value);
          if (matches) {
            const id = docPath.split("/")[1];
            docs.push({ id, exists: true, ref: makeDocRef("posts", id), data: () => ({ ...data }) });
          }
        }
        return makeSnap(docs);
      }
      if (colName === "referrals") {
        const docs: DocSnapLike[] = [];
        for (const [docPath, data] of referralsState.entries()) {
          const matches = filters.every((f) => data[f.field] === f.value);
          if (matches) {
            const id = docPath.split("/")[1];
            docs.push({ id, exists: true, ref: makeDocRef("referrals", id), data: () => ({ ...data }) });
          }
        }
        return makeSnap(docs);
      }
      return makeSnap([]);
    },
  });

  const db: FirestoreLike = {
    collection(name) {
      return {
        ...makeCollectionQuery(name),
        doc(id: string) {
          return makeDocRef(name, id);
        },
      };
    },
    collectionGroup(name) {
      return makeCollectionQuery(`group:${name}`);
    },
    batch() {
      const refs: string[] = [];
      return {
        delete(ref) {
          refs.push(ref.path);
        },
        async commit() {
          if (options.failBatchCommit) {
            throw new Error("Firestore batch failure");
          }
          for (const p of refs) {
            postsState.delete(p);
            referralsState.delete(p);
          }
          deletedPaths.push(...refs);
        },
      };
    },
    async runTransaction(fn) {
      return fn({
        async get(ref) {
          const data = postsState.get(ref.path);
          return {
            exists: Boolean(data),
            ref,
            data: () => (data ? { ...data } : undefined),
          };
        },
        update(ref, patch) {
          const prev = postsState.get(ref.path) ?? {};
          const next = { ...prev, ...patch };
          postsState.set(ref.path, next);
          updatedDocs.push({ path: ref.path, data: next });
        },
      });
    },
  };

  return { db, deletedPaths, updatedDocs, queriedFilters, postsState, referralsState };
}

describe("Backend account deletion ownership, completeness & hardening", () => {
  it("rejects missing or invalid authorization headers", async () => {
    const verifyIdToken = vi.fn();
    await expect(resolveAuthenticatedUid({ verifyIdToken }, undefined)).rejects.toThrow(/Missing Bearer token/);
    await expect(resolveAuthenticatedUid({ verifyIdToken }, "Bearer   ")).rejects.toThrow(/Empty Bearer token/);
    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  it("extracts verified UID strictly from Firebase ID token", async () => {
    const verifyIdToken = vi.fn().mockResolvedValue({ uid: "verified-uid-123" });
    const uid = await resolveAuthenticatedUid({ verifyIdToken }, "Bearer valid-jwt");
    expect(uid).toBe("verified-uid-123");
    expect(verifyIdToken).toHaveBeenCalledWith("valid-jwt", true);
  });

  it("scrubs deleted user's comments from other users' posts while preserving other comments and fields (C2)", async () => {
    const { db, deletedPaths, postsState } = createMockDb({
      posts: [
        {
          id: "other-post-1",
          data: {
            authorId: "other-user",
            author: "Other User",
            content: "Keep this post",
            comments: [
              { id: "c1", authorId: "uid-abc", author: "Me", text: "Delete my comment", timestamp: "2026-01-01" },
              { id: "c2", authorId: "other-user-2", author: "Friend", text: "Keep friend comment", timestamp: "2026-01-02" },
            ],
          },
        },
        {
          id: "my-post-1",
          data: {
            authorId: "uid-abc",
            author: "Me",
            content: "Delete my post",
            comments: [],
          },
        },
      ],
    });
    const deleteUser = vi.fn().mockResolvedValue(undefined);

    const result = await deleteAccountForUid({ db, auth: { deleteUser } }, "uid-abc");

    expect(result.scrubbedPosts).toBe(1);
    expect(deletedPaths).toContain("posts/my-post-1");
    expect(deletedPaths).not.toContain("posts/other-post-1");

    const remainingPost = postsState.get("posts/other-post-1");
    expect(remainingPost?.content).toBe("Keep this post");
    expect(remainingPost?.comments).toEqual([
      { id: "c2", authorId: "other-user-2", author: "Friend", text: "Keep friend comment", timestamp: "2026-01-02" },
    ]);
  });

  it("deletes referrals in both referredUserId and referrerUserId roles without duplicate errors (C3)", async () => {
    const { db, deletedPaths } = createMockDb({
      referrals: [
        { id: "ref-as-referred", data: { referredUserId: "uid-abc", referrerUserId: "other-1" } },
        { id: "ref-as-referrer", data: { referredUserId: "other-2", referrerUserId: "uid-abc" } },
        { id: "ref-both", data: { referredUserId: "uid-abc", referrerUserId: "uid-abc" } },
        { id: "ref-unrelated", data: { referredUserId: "other-1", referrerUserId: "other-2" } },
      ],
    });
    const deleteUser = vi.fn().mockResolvedValue(undefined);

    await deleteAccountForUid({ db, auth: { deleteUser } }, "uid-abc");

    expect(deletedPaths).toContain("referrals/ref-as-referred");
    expect(deletedPaths).toContain("referrals/ref-as-referrer");
    expect(deletedPaths).toContain("referrals/ref-both");
    expect(deletedPaths.filter((p) => p === "referrals/ref-both")).toHaveLength(1);
    expect(deletedPaths).not.toContain("referrals/ref-unrelated");
  });

  it("queries only caller-owned docs and deletes Auth user only after Firestore cleanup succeeds", async () => {
    const { db, deletedPaths, queriedFilters } = createMockDb();
    const deleteUser = vi.fn().mockResolvedValue(undefined);

    const result = await deleteAccountForUid({ db, auth: { deleteUser } }, "uid-abc");

    expect(result.authDeleted).toBe(true);
    expect(deleteUser).toHaveBeenCalledWith("uid-abc");
    for (const col of USER_ID_DOC_COLLECTIONS) {
      expect(deletedPaths).toContain(`${col}/uid-abc`);
    }
    expect(queriedFilters.every((f) => f.value === "uid-abc")).toBe(true);
    expect(queriedFilters.length).toBeGreaterThanOrEqual(USER_ID_FIELD_COLLECTIONS.length);
  });

  it("does not delete Firebase Auth account if Firestore cleanup fails", async () => {
    const { db } = createMockDb({ failBatchCommit: true });
    const deleteUser = vi.fn().mockResolvedValue(undefined);

    await expect(deleteAccountForUid({ db, auth: { deleteUser } }, "uid-abc")).rejects.toThrow(
      "Firestore batch failure",
    );
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("configures COLLECTION_GROUP fieldOverrides for comments.authorId and likes.userId in firestore.indexes.json (C1)", () => {
    const raw = fs.readFileSync(path.resolve(process.cwd(), "firestore.indexes.json"), "utf-8");
    const parsed = JSON.parse(raw) as {
      indexes: unknown[];
      fieldOverrides: Array<{
        collectionGroup: string;
        fieldPath: string;
        indexes: Array<{ order: string; queryScope: string }>;
      }>;
    };

    expect(parsed.indexes).toHaveLength(2);
    expect(parsed.fieldOverrides).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          collectionGroup: "comments",
          fieldPath: "authorId",
          indexes: expect.arrayContaining([
            expect.objectContaining({ queryScope: "COLLECTION_GROUP" }),
          ]),
        }),
        expect.objectContaining({
          collectionGroup: "likes",
          fieldPath: "userId",
          indexes: expect.arrayContaining([
            expect.objectContaining({ queryScope: "COLLECTION_GROUP" }),
          ]),
        }),
      ]),
    );
  });

  it("restricts production CORS to goldenakhirabuilder1.vercel.app and sanitizes 500 error responses (I1, I2)", async () => {
    expect(getAllowedCorsOrigins({})).toEqual([PRODUCTION_ORIGIN]);
    expect(
      getAllowedCorsOrigins({ FUNCTIONS_EMULATOR: "true", DEV_CORS_ORIGIN: "http://localhost:5173" }),
    ).toEqual([PRODUCTION_ORIGIN, "http://localhost:5173"]);

    const { db } = createMockDb({ failBatchCommit: true });
    const logError = vi.fn();
    let statusCode = 0;
    let jsonBody: unknown = null;
    const res = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(body: unknown) {
        jsonBody = body;
      },
    };

    await handleDeleteUserAccountRequest(
      { method: "POST", headers: { authorization: "Bearer valid-token" } },
      res,
      {
        auth: {
          verifyIdToken: vi.fn().mockResolvedValue({ uid: "uid-abc" }),
          deleteUser: vi.fn(),
        },
        db,
        logError,
      },
    );

    expect(statusCode).toBe(500);
    expect(jsonBody).toEqual({
      ok: false,
      error: "Account deletion failed. Please try again later.",
    });
    expect(JSON.stringify(jsonBody)).not.toContain("Firestore batch failure");
    expect(logError).toHaveBeenCalledWith(
      "Account deletion failed",
      expect.objectContaining({ uid: "uid-abc", error: "Firestore batch failure" }),
    );
  });
});
