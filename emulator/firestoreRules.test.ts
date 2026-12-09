import { readFileSync } from "node:fs";
import path from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentReference,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const PROJECT_ID = "demo-goldenakhira";
const USER_A = "user-a";
const USER_B = "user-b";
const ADMIN = "admin-user";

let testEnv: RulesTestEnvironment;

function validUser(uid: string, role: "user" | "admin" = "user") {
  return {
    name: uid,
    email: `${uid}@example.test`,
    streak: 0,
    totalPoints: 0,
    role,
    referralCode: uid.toUpperCase(),
    lastActiveDate: "2026-01-01",
  };
}

function validComment(authorId: string, id = `comment-${authorId}`) {
  return {
    id,
    author: authorId,
    authorId,
    text: "A concise comment",
    timestamp: "2026-01-01T00:00:00.000Z",
  };
}

function postData(authorId: string, overrides: Record<string, unknown> = {}) {
  return {
    author: authorId,
    authorId,
    content: "Assalamu alaikum",
    timestamp: serverTimestamp(),
    comments: [] as unknown[],
    ...overrides,
  };
}

async function seedUser(uid: string, role: "user" | "admin" = "user") {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "users", uid), validUser(uid, role));
  });
}

async function seedPost(id: string, data: Record<string, unknown>) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "posts", id), data);
  });
}

async function seedReport(id: string, data: Record<string, unknown>) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "postReports", id), data);
  });
}

async function seedDoc(collectionName: string, id: string, data: Record<string, unknown>) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), collectionName, id), data);
  });
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync(path.resolve(process.cwd(), "firestore.rules"), "utf8"),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await seedUser(USER_A);
  await seedUser(USER_B);
  await seedUser(ADMIN, "admin");
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("Firestore emulator: community post rules", () => {
  it("denies unauthenticated reads and writes", async () => {
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now() }));
    const guest = testEnv.unauthenticatedContext().firestore();

    await assertFails(getDoc(doc(guest, "posts", "p1")));
    await assertFails(setDoc(doc(guest, "posts", "p2"), postData(USER_A)));
    await assertFails(deleteDoc(doc(guest, "posts", "p1")));
  });

  it("allows a valid authenticated create and rejects identity substitution", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const ref = doc(collection(userA, "posts"));
    await assertSucceeds(setDoc(ref, postData(USER_A)));
    expect((await getDoc(ref)).data()?.authorId).toBe(USER_A);

    const userB = testEnv.authenticatedContext(USER_B).firestore();
    await assertFails(setDoc(doc(collection(userB, "posts")), postData(USER_A, { author: USER_B })));
  });

  it("rejects invalid fields, oversized content, missing comments, and client timestamps", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();

    await assertFails(setDoc(doc(collection(userA, "posts")), postData(USER_A, { likeCount: 0 })));
    await assertFails(setDoc(doc(collection(userA, "posts")), postData(USER_A, { content: "" })));
    await assertFails(setDoc(doc(collection(userA, "posts")), postData(USER_A, { content: "x".repeat(501) })));
    const missingComments = postData(USER_A) as Record<string, unknown>;
    delete missingComments.comments;
    await assertFails(setDoc(doc(collection(userA, "posts")), missingComments));
    await assertFails(setDoc(doc(collection(userA, "posts")), postData(USER_A, { timestamp: Timestamp.now() })));
    await assertFails(setDoc(doc(collection(userA, "posts")), postData(USER_A, { author: "" })));
  });

  it("allows owner edits/deletes but blocks other users and protects immutable fields", async () => {
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now() }));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(userA, "posts", "p1");

    await assertSucceeds(updateDoc(ref, { content: "Edited by owner" }));
    await assertFails(updateDoc(doc(userB, "posts", "p1"), { content: "Hacked" }));
    await assertFails(updateDoc(ref, { authorId: USER_B }));
    await assertFails(updateDoc(ref, { content: "x".repeat(501) }));
    await assertFails(deleteDoc(doc(userB, "posts", "p1")));
    await assertSucceeds(deleteDoc(doc(admin, "posts", "p1")));

    await seedPost("p2", postData(USER_A, { timestamp: Timestamp.now() }));
    await assertSucceeds(deleteDoc(doc(userA, "posts", "p2")));
  });
});

describe("Firestore emulator: comment rules", () => {
  it("allows a valid self-authored append and rejects impersonation or weak payloads", async () => {
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now() }));
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const ref = doc(userB, "posts", "p1");

    await assertSucceeds(updateDoc(ref, { comments: [validComment(USER_B)] }));
    await assertFails(updateDoc(ref, { comments: [validComment(USER_B), { ...validComment(USER_B), authorId: USER_A }] }));
    await assertFails(updateDoc(ref, { comments: [{ ...validComment(USER_B), text: "x".repeat(301) }] }));
    await assertFails(updateDoc(ref, { comments: [{ ...validComment(USER_B), text: "" }] }));
    await assertFails(updateDoc(ref, { comments: [{ ...validComment(USER_B), author: "" }] }));
    await assertFails(updateDoc(ref, { comments: [{ ...validComment(USER_B), timestamp: "" }] }));
    await assertFails(updateDoc(ref, { comments: [{ ...validComment(USER_B), extra: "field" }] }));
    await assertFails(updateDoc(ref, { content: "Changed", comments: [validComment(USER_B), validComment(USER_B, "c2")] }));
  });

  it("enforces the 300-comment cap", async () => {
    const comments = Array.from({ length: 300 }, (_, index) => validComment(USER_B, `c${index}`));
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now(), comments }));
    const userB = testEnv.authenticatedContext(USER_B).firestore();

    await assertFails(updateDoc(doc(userB, "posts", "p1"), {
      comments: [...comments, validComment(USER_B, "c300")],
    }));
  });

  it("allows comment authors and post owners to delete comments, but not other users", async () => {
    const comments = [validComment(USER_B, "c1"), validComment(USER_A, "c2")];
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now(), comments }));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();

    await assertSucceeds(updateDoc(doc(userB, "posts", "p1"), { comments: [comments[1]] }));
    await assertFails(updateDoc(doc(userB, "posts", "p1"), { comments: [] }));
    await assertSucceeds(updateDoc(doc(userA, "posts", "p1"), { comments: [] }));
  });

  it("rejects bulk deletion where only the first removed comment belongs to the requester", async () => {
    const comments = [
      validComment(USER_B, "c1"),
      validComment(USER_A, "c2"),
      validComment(USER_B, "c3"),
    ];
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now(), comments }));
    const userB = testEnv.authenticatedContext(USER_B).firestore();

    await assertFails(updateDoc(doc(userB, "posts", "p1"), { comments: [comments[2]] }));
  });
});

describe("Firestore emulator: like rules", () => {
  function likeData(postId: string, userId: string, overrides: Record<string, unknown> = {}) {
    return { postId, userId, createdAt: serverTimestamp(), ...overrides };
  }

  beforeEach(async () => {
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now() }));
  });

  it("allows users to create their own like identities", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const ref = doc(userA, "posts", "p1", "likes", USER_A);
    await assertSucceeds(setDoc(ref, likeData("p1", USER_A)));
    expect((await getDoc(ref)).data()?.userId).toBe(USER_A);
  });

  it("rejects likes under a post that does not exist", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();

    await assertFails(setDoc(doc(userA, "posts", "missing", "likes", USER_A), likeData("missing", USER_A)));
  });

  it("rejects duplicate writes, foreign identities, invalid fields, and protected updates", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const ownRef: DocumentReference = doc(userA, "posts", "p1", "likes", USER_A);

    await assertSucceeds(setDoc(ownRef, likeData("p1", USER_A)));
    // A second write to the deterministic document resolves to update, which is denied.
    await assertFails(setDoc(ownRef, likeData("p1", USER_A)));
    await assertFails(updateDoc(ownRef, { userId: USER_B }));
    await assertFails(setDoc(doc(userA, "posts", "p1", "likes", USER_B), likeData("p1", USER_B)));
    await assertFails(setDoc(doc(userB, "posts", "p1", "likes", USER_B), likeData("p1", USER_A)));
    await assertFails(setDoc(doc(userA, "posts", "p1", "likes", USER_A), likeData("p2", USER_A)));
    await assertFails(setDoc(doc(userA, "posts", "p1", "likes", USER_A), likeData("p1", USER_A, { likeCount: 1 })));
    await assertFails(setDoc(doc(userA, "posts", "p1", "likes", USER_A), {
      postId: "p1", userId: USER_A, createdAt: Timestamp.now(),
    }));
  });

  it("allows owners to unlike and denies deleting another user's like", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "posts", "p1", "likes", USER_B), {
        postId: "p1", userId: USER_B, createdAt: Timestamp.now(),
      });
    });
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();

    await assertFails(deleteDoc(doc(userA, "posts", "p1", "likes", USER_B)));
    await assertSucceeds(deleteDoc(doc(userB, "posts", "p1", "likes", USER_B)));
  });
});

describe("Firestore emulator: report rules", () => {
  function reportData(overrides: Record<string, unknown> = {}) {
    return {
      id: "p1_user-b",
      postId: "p1",
      reporterId: USER_B,
      reason: "spam",
      details: "Repeated links",
      status: "open",
      createdAt: serverTimestamp(),
      ...overrides,
    };
  }

  beforeEach(async () => {
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now() }));
  });

  it("creates valid reports with the open status and rejects invalid clients", async () => {
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const ref = doc(userB, "postReports", "p1_user-b");

    await assertSucceeds(setDoc(ref, reportData()));
    expect((await getDoc(ref)).data()?.status).toBe("open");

    await assertFails(setDoc(doc(userB, "postReports", "p1_user-a"), {
      ...reportData(), id: "p1_user-a", reporterId: USER_A,
    }));
    await assertFails(setDoc(doc(userB, "postReports", "p1_user-b"), reportData({ status: "reviewed" })));
    await assertFails(setDoc(doc(userB, "postReports", "p1_user-b"), reportData({ reason: "unknown" })));
    await assertFails(setDoc(doc(userB, "postReports", "p1_user-b"), reportData({ details: "x".repeat(301) })));
    await assertFails(setDoc(doc(userB, "postReports", "missing_user-b"), {
      ...reportData(), id: "missing_user-b", postId: "missing",
    }));
  });

  it("keeps report data private to the reporter and admins", async () => {
    await seedReport("p1_user-b", reportData({ createdAt: Timestamp.now() }));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();

    await assertSucceeds(getDoc(doc(userB, "postReports", "p1_user-b")));
    await assertSucceeds(getDoc(doc(admin, "postReports", "p1_user-b")));
    await assertFails(getDoc(doc(userA, "postReports", "p1_user-b")));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), "postReports", "p1_user-b")));
  });

  it("allows a safe missing-report existence probe without exposing report data", async () => {
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const missing = await getDoc(doc(userB, "postReports", "p1_missing"));
    expect(missing.exists()).toBe(false);
  });

  it("allows admin-only moderation and blocks ordinary users", async () => {
    await seedReport("p1_user-b", reportData({ createdAt: Timestamp.now() }));
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(userB, "postReports", "p1_user-b");

    await assertFails(updateDoc(ref, { status: "dismissed" }));
    await assertFails(deleteDoc(ref));
    await assertFails(updateDoc(doc(admin, "postReports", "p1_user-b"), { reporterId: USER_A }));
    await assertSucceeds(updateDoc(doc(admin, "postReports", "p1_user-b"), {
      status: "reviewed",
      reviewedBy: ADMIN,
      reviewedAt: Timestamp.now(),
      resolution: "Confirmed after review",
    }));
    await assertSucceeds(deleteDoc(doc(admin, "postReports", "p1_user-b")));
  });
});

describe("Firestore emulator: additional community security probes", () => {
  it("allows one more valid comment on a post that already has comments", async () => {
    const existing = validComment(USER_B, "c1");
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now(), comments: [existing] }));
    const userA = testEnv.authenticatedContext(USER_A).firestore();

    await assertSucceeds(updateDoc(doc(userA, "posts", "p1"), {
      comments: [existing, validComment(USER_A, "c2")],
    }));
    const comments = (await getDoc(doc(userA, "posts", "p1"))).data()?.comments as unknown[];
    expect(comments).toHaveLength(2);
    expect(comments[0]).toEqual(existing);

    // The append path must not be usable to rewrite an existing comment.
    await assertFails(updateDoc(doc(userA, "posts", "p1"), {
      comments: [{ ...existing, text: "Rewritten" }, validComment(USER_A, "c3")],
    }));
  });

  it("does not allow comment impersonation through the comments subcollection", async () => {
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now() }));
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const ref = doc(userB, "posts", "p1", "comments", "c1");

    await assertFails(setDoc(ref, { authorId: USER_A, content: "Impersonated" }));
    await assertSucceeds(setDoc(ref, { authorId: USER_B, content: "Own comment" }));
    await assertFails(updateDoc(ref, { authorId: USER_A }));
    await assertFails(updateDoc(ref, { content: "x".repeat(301) }));
    await assertSucceeds(deleteDoc(ref));
  });

  it("keeps report reads private when the reporter UID contains a separator", async () => {
    const reporterId = "a_victim";
    await seedReport("p1_a_victim", {
      id: "p1_a_victim",
      postId: "p1",
      reporterId,
      reason: "abuse",
      details: "Private details",
      status: "open",
      createdAt: Timestamp.now(),
    });

    await assertFails(getDoc(doc(testEnv.authenticatedContext("victim").firestore(), "postReports", "p1_a_victim")));
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext(reporterId).firestore(), "postReports", "p1_a_victim")));
  });
});

describe("Firestore emulator: moderation authorization", () => {
  it("does not let ordinary users gain admin permissions through their profile", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const ref = doc(userA, "users", USER_A);

    await assertFails(updateDoc(ref, { role: "admin" }));
    expect((await getDoc(ref)).data()?.role).toBe("user");
  });

  it("uses the actual user role for admin-only moderation operations", async () => {
    await seedPost("p1", postData(USER_A, { timestamp: Timestamp.now() }));
    await seedReport("p1_user-b", {
      id: "p1_user-b",
      postId: "p1",
      reporterId: USER_B,
      reason: "abuse",
      details: "Harassment",
      status: "open",
      createdAt: Timestamp.now(),
    });

    await assertFails(deleteDoc(doc(testEnv.authenticatedContext(USER_B).firestore(), "posts", "p1")));
    await assertSucceeds(deleteDoc(doc(testEnv.authenticatedContext(ADMIN).firestore(), "posts", "p1")));
    await assertSucceeds(updateDoc(doc(testEnv.authenticatedContext(ADMIN).firestore(), "postReports", "p1_user-b"), {
      status: "actioned",
    }));
  });

  it("preserves the deny-all fallback for unconfigured collections", async () => {
    const guest = testEnv.unauthenticatedContext().firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();

    await assertFails(setDoc(doc(guest, "unknownCollection", "x"), { value: 1 }));
    await assertFails(setDoc(doc(admin, "unknownCollection", "x"), { value: 1 }));
  });
});

describe("Firestore emulator: Phase 6 feedback rules", () => {
  function feedbackData(userId: string, overrides: Record<string, unknown> = {}) {
    return {
      userId,
      category: "bug",
      subject: "Login problem",
      message: "A short description",
      status: "new",
      createdAt: serverTimestamp(),
      ...overrides,
    };
  }

  it("keeps feedback private to its owner and administrators", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();
    const ref = doc(collection(userA, "feedback"));

    await assertSucceeds(setDoc(ref, feedbackData(USER_A)));
    await assertSucceeds(getDoc(doc(userA, "feedback", ref.id)));
    await assertSucceeds(getDoc(doc(admin, "feedback", ref.id)));
    await assertFails(getDoc(doc(userB, "feedback", ref.id)));
    await assertFails(getDoc(doc(guest, "feedback", ref.id)));
    await assertSucceeds(getDocs(collection(admin, "feedback")));
    await assertFails(getDocs(collection(userB, "feedback")));
  });

  it("rejects forged feedback fields and non-owner status changes", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(collection(userA, "feedback"));

    await assertFails(setDoc(doc(collection(userA, "feedback")), feedbackData(USER_B)));
    await assertFails(setDoc(doc(collection(userA, "feedback")), feedbackData(USER_A, { status: "resolved" })));
    await assertFails(setDoc(doc(collection(userA, "feedback")), feedbackData(USER_A, { adminResponse: "trusted" })));
    await assertFails(setDoc(doc(collection(userA, "feedback")), feedbackData(USER_A, { createdAt: Timestamp.now() })));
    await assertFails(setDoc(doc(collection(userA, "feedback")), feedbackData(USER_A, { category: "unknown" })));
    await assertSucceeds(setDoc(ref, feedbackData(USER_A)));
    await assertFails(updateDoc(doc(userA, "feedback", ref.id), { status: "resolved" }));
    await assertFails(updateDoc(doc(userB, "feedback", ref.id), { status: "resolved" }));
    await assertSucceeds(updateDoc(doc(admin, "feedback", ref.id), {
      status: "resolved", adminResponse: "Reviewed", updatedAt: serverTimestamp(),
    }));
    await assertFails(deleteDoc(doc(admin, "feedback", ref.id)));
  });

  it("isolates admin-only internal notes from feedback owners", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "feedback", "f1"), {
        userId: USER_A, category: "bug", subject: "Subject", message: "Message",
        status: "new", createdAt: Timestamp.now(),
      });
    });
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(admin, "feedback", "f1", "internalNotes", "n1");

    await assertFails(getDocs(collection(userA, "feedback", "f1", "internalNotes")));
    await assertFails(setDoc(doc(userA, "feedback", "f1", "internalNotes", "n2"), {
      feedbackId: "f1", authorId: USER_A, note: "hidden", createdAt: serverTimestamp(),
    }));
    await assertSucceeds(setDoc(ref, {
      feedbackId: "f1", authorId: ADMIN, note: "Admin only", createdAt: serverTimestamp(),
    }));
    await assertSucceeds(getDoc(doc(admin, "feedback", "f1", "internalNotes", "n1")));
    await assertFails(updateDoc(ref, { note: "Edited" }));
  });
});

describe("Firestore emulator: Phase 6 educational content and announcement rules", () => {
  function contentData(status: string, overrides: Record<string, unknown> = {}) {
    return {
      type: "article",
      title: "A short article",
      description: "Description",
      content: "Admin-authored body",
      category: "general",
      coverImageUrl: null,
      reference: "",
      status,
      authorId: ADMIN,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...overrides,
    };
  }

  function announcementData(status: string, overrides: Record<string, unknown> = {}) {
    return {
      title: "Announcement", body: "In-app message", type: "announcement", status,
      authorId: ADMIN, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...overrides,
    };
  }

  it("shows only published content and announcements to ordinary users", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "educationalContent", "published"), {
        ...contentData("published"), createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      });
      await setDoc(doc(context.firestore(), "educationalContent", "draft"), {
        ...contentData("draft"), createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      });
      await setDoc(doc(context.firestore(), "announcements", "published"), {
        ...announcementData("published"), createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      });
      await setDoc(doc(context.firestore(), "announcements", "draft"), {
        ...announcementData("draft"), createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      });
    });
    const guest = testEnv.unauthenticatedContext().firestore();
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();

    await assertSucceeds(getDoc(doc(guest, "educationalContent", "published")));
    await assertFails(getDoc(doc(guest, "educationalContent", "draft")));
    await assertSucceeds(getDoc(doc(userA, "announcements", "published")));
    await assertFails(getDoc(doc(userA, "announcements", "draft")));
    await assertSucceeds(getDoc(doc(admin, "educationalContent", "draft")));
    await assertSucceeds(getDoc(doc(admin, "announcements", "draft")));
  });

  it("allows only admins to publish, edit, unpublish, and archive", async () => {
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();

    await assertSucceeds(setDoc(doc(admin, "educationalContent", "c1"), contentData("draft")));
    await assertFails(setDoc(doc(userA, "educationalContent", "c2"), contentData("draft")));
    await assertFails(setDoc(doc(guest, "educationalContent", "c3"), contentData("published")));
    await assertFails(setDoc(doc(admin, "educationalContent", "c4"), contentData("draft", { coverImageUrl: "http://example.test/c.png" })));
    await assertFails(setDoc(doc(admin, "educationalContent", "c5"), contentData("draft", { status: "unknown" })));
    await assertSucceeds(updateDoc(doc(admin, "educationalContent", "c1"), { status: "published", updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(userA, "educationalContent", "c1"), { status: "archived" }));
    await assertSucceeds(updateDoc(doc(admin, "educationalContent", "c1"), { status: "archived", updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(admin, "educationalContent", "c1")));

    await assertSucceeds(setDoc(doc(admin, "announcements", "a1"), announcementData("published")));
    await assertFails(setDoc(doc(userA, "announcements", "a2"), announcementData("published")));
    await assertFails(setDoc(doc(admin, "announcements", "a3"), announcementData("published", { body: "" })));
    await assertSucceeds(updateDoc(doc(admin, "announcements", "a1"), { status: "archived", updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(userA, "announcements", "a1"), { status: "draft" }));
  });
});

describe("Firestore emulator: Phase 6 analytics event rules", () => {
  function eventData(overrides: Record<string, unknown> = {}) {
    return {
      sessionId: "session-1",
      userId: null,
      authState: "anonymous",
      eventType: "page_view",
      path: "/",
      featureId: null,
      contentId: null,
      timestamp: serverTimestamp(),
      ...overrides,
    };
  }

  it("accepts minimal anonymous events and allows admin-only reads", async () => {
    const guest = testEnv.unauthenticatedContext().firestore();
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(collection(guest, "analyticsEvents"));

    await assertSucceeds(setDoc(ref, eventData()));
    await assertSucceeds(getDoc(doc(admin, "analyticsEvents", ref.id)));
    await assertFails(getDoc(doc(userA, "analyticsEvents", ref.id)));
    await assertSucceeds(getDocs(collection(admin, "analyticsEvents")));
    await assertFails(getDocs(collection(userA, "analyticsEvents")));
  });

  it("rejects personal data, forged identity, and event mutation", async () => {
    const guest = testEnv.unauthenticatedContext().firestore();
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(collection(guest, "analyticsEvents"));

    await assertFails(setDoc(doc(collection(guest, "analyticsEvents")), eventData({ email: "private@example.test" })));
    await assertFails(setDoc(doc(collection(guest, "analyticsEvents")), eventData({ userId: USER_A })));
    await assertFails(setDoc(doc(collection(guest, "analyticsEvents")), eventData({ authState: "authenticated" })));
    await assertFails(setDoc(doc(collection(userA, "analyticsEvents")), eventData({ userId: USER_B, authState: "authenticated" })));
    await assertFails(setDoc(doc(collection(userA, "analyticsEvents")), eventData({ path: "x".repeat(201) })));
    await assertSucceeds(setDoc(ref, eventData()));
    await assertFails(updateDoc(doc(admin, "analyticsEvents", ref.id), { path: "/changed" }));
    await assertFails(deleteDoc(doc(admin, "analyticsEvents", ref.id)));
  });
});

describe("Firestore emulator: Quran goal rules", () => {
  function goalData(userId: string, period: string, overrides: Record<string, unknown> = {}) {
    const createdAt = Timestamp.fromMillis(1_700_000_000_000);
    return {
      userId,
      period,
      unit: "pages",
      target: 30,
      progress: 0,
      completed: false,
      createdAt,
      updatedAt: createdAt,
      ...overrides,
    };
  }

  async function seedGoal(goalId: string, data: Record<string, unknown>) {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "quranGoals", goalId), data);
    });
  }

  it("allows an owner to create a new goal", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const goalId = `${USER_A}_daily`;

    await assertSucceeds(setDoc(doc(userA, "quranGoals", goalId), goalData(USER_A, "daily", {
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })));

    const snap = await getDoc(doc(userA, "quranGoals", goalId));
    expect(snap.exists()).toBe(true);
    expect(snap.data()).toMatchObject({ userId: USER_A, period: "daily", progress: 0 });
  });

  it("allows an owner to update a goal and preserves createdAt", async () => {
    const goalId = `${USER_A}_weekly`;
    await seedGoal(goalId, goalData(USER_A, "weekly"));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const ref = doc(userA, "quranGoals", goalId);
    const before = await getDoc(ref);

    await assertSucceeds(updateDoc(ref, {
      unit: "surah",
      target: 7,
      progress: 0,
      completed: false,
      updatedAt: serverTimestamp(),
    }));

    const after = await getDoc(ref);
    expect(after.data()?.createdAt).toEqual(before.data()?.createdAt);
    expect(after.data()).toMatchObject({
      userId: USER_A,
      period: "weekly",
      unit: "surah",
      target: 7,
      progress: 0,
      completed: false,
    });
  });

  it("denies a non-owner modifying another user's goal", async () => {
    const goalId = `${USER_A}_daily`;
    await seedGoal(goalId, goalData(USER_A, "daily"));
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const ref = doc(userB, "quranGoals", goalId);

    await assertFails(getDoc(ref));
    await assertFails(updateDoc(ref, { target: 999 }));
    await assertFails(deleteDoc(ref));

    const userA = testEnv.authenticatedContext(USER_A).firestore();
    expect((await getDoc(doc(userA, "quranGoals", goalId))).data()?.target).toBe(30);
  });

  it("allows an owner to delete a goal", async () => {
    const goalId = `${USER_A}_monthly`;
    await seedGoal(goalId, goalData(USER_A, "monthly"));
    const userA = testEnv.authenticatedContext(USER_A).firestore();

    await assertSucceeds(deleteDoc(doc(userA, "quranGoals", goalId)));

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const snap = await getDoc(doc(context.firestore(), "quranGoals", goalId));
      expect(snap.exists()).toBe(false);
    });
  });

  it("denies unauthorized goal deletion", async () => {
    const goalId = `${USER_A}_daily`;
    await seedGoal(goalId, goalData(USER_A, "daily"));
    const userB = testEnv.authenticatedContext(USER_B).firestore();

    await assertFails(deleteDoc(doc(userB, "quranGoals", goalId)));

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const snap = await getDoc(doc(context.firestore(), "quranGoals", goalId));
      expect(snap.exists()).toBe(true);
    });
  });
});

describe("Firestore emulator: user profile rules", () => {
  function profile(uid: string, overrides: Record<string, unknown> = {}) {
    return { ...validUser(uid), ...overrides };
  }

  it("allows a new owner to create a valid profile and rejects privileged fields", async () => {
    const newUid = "new-user";
    const newUser = testEnv.authenticatedContext(newUid).firestore();

    await assertSucceeds(setDoc(doc(newUser, "users", newUid), profile(newUid, { createdAt: serverTimestamp() })));
    expect((await getDoc(doc(newUser, "users", newUid))).data()).toMatchObject({
      role: "user",
      totalPoints: 0,
      streak: 0,
      referralCode: "NEW-USER",
      lastActiveDate: "2026-01-01",
    });

    await assertFails(setDoc(doc(testEnv.authenticatedContext("forged-role").firestore(), "users", "forged-role"), profile("forged-role", { role: "admin" })));
    await assertFails(setDoc(doc(testEnv.authenticatedContext("forged-points").firestore(), "users", "forged-points"), profile("forged-points", { totalPoints: 10 })));
    await assertFails(setDoc(doc(testEnv.authenticatedContext("forged-streak").firestore(), "users", "forged-streak"), profile("forged-streak", { streak: 1 })));
    await assertFails(setDoc(doc(testEnv.authenticatedContext("forged-time").firestore(), "users", "forged-time"), profile("forged-time", { createdAt: Timestamp.now() })));

    const incomplete = profile("incomplete") as Record<string, unknown>;
    delete incomplete.email;
    await assertFails(setDoc(doc(testEnv.authenticatedContext("incomplete").firestore(), "users", "incomplete"), incomplete));
  });

  it("allows authenticated reads and owner edits while protecting immutable profile fields", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();

    await assertSucceeds(getDoc(doc(userA, "users", USER_A)));
    await assertSucceeds(getDoc(doc(userB, "users", USER_A)));
    await assertFails(getDoc(doc(guest, "users", USER_A)));

    await assertSucceeds(updateDoc(doc(userA, "users", USER_A), { name: "Aisha" }));
    await assertFails(updateDoc(doc(userA, "users", USER_A), { email: "changed@example.test" }));
    await assertFails(updateDoc(doc(userA, "users", USER_A), { referralCode: "HACKED" }));
    await assertFails(updateDoc(doc(userA, "users", USER_A), { referredBy: "REFERRER" }));
    await assertFails(updateDoc(doc(userA, "users", USER_A), { createdAt: Timestamp.now() }));
    await assertFails(updateDoc(doc(userB, "users", USER_A), { name: "Impostor" }));
    await assertFails(deleteDoc(doc(userB, "users", USER_A)));
    await assertSucceeds(deleteDoc(doc(admin, "users", USER_B)));
  });

  it("freezes points and streak for owners; admin cannot bypass owner-only profile updates", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(userA, "users", USER_A);

    await assertFails(updateDoc(ref, { totalPoints: 500 }));
    await assertFails(updateDoc(ref, { streak: 30 }));
    await assertFails(updateDoc(ref, { totalPoints: 500, streak: 30 }));
    // Rules gate updates on isOwner(userId); admin role does not grant cross-user profile writes.
    await assertFails(updateDoc(doc(admin, "users", USER_A), { totalPoints: 500, streak: 30 }));
    expect((await getDoc(ref)).data()).toMatchObject({ totalPoints: 0, streak: 0 });
  });
});

describe("Firestore emulator: Quran progress rules", () => {
  function progressData(userId: string) {
    return { userId, pagesRead: 12, lastUpdated: serverTimestamp() };
  }

  it("allows owner writes and authenticated reads but blocks non-owner writes", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();
    const ref = doc(userA, "quranProgress", USER_A);

    await assertSucceeds(setDoc(ref, progressData(USER_A)));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(getDoc(doc(userB, "quranProgress", USER_A)));
    await assertFails(getDoc(doc(guest, "quranProgress", USER_A)));
    await assertFails(setDoc(doc(userB, "quranProgress", USER_A), progressData(USER_A)));
    await assertFails(deleteDoc(doc(userB, "quranProgress", USER_A)));
    await assertFails(setDoc(doc(userA, "quranProgress", "forged-score"), {
      ...progressData(USER_A),
      sasPoints: 999999,
    }));
    await assertFails(updateDoc(ref, { sasPoints: 999999 }));
    await assertSucceeds(deleteDoc(ref));
  });

  it("preserves legacy score fields while allowing ordinary progress updates", async () => {
    await seedDoc("quranProgress", USER_A, {
      ...progressData(USER_A),
      sasPoints: 100,
      streak: 3,
      sasUpdatedAt: Timestamp.now(),
    });
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const ref = doc(userA, "quranProgress", USER_A);

    await assertSucceeds(updateDoc(ref, { pagesRead: 13 }));
    await assertFails(updateDoc(ref, { sasPoints: 100000 }));
    await assertFails(updateDoc(ref, { streak: 100000 }));
  });

  it("allows authenticated collection queries but denies guests", async () => {
    await seedDoc("quranProgress", USER_A, { userId: USER_A, pagesRead: 5, lastUpdated: Timestamp.now() });
    await seedDoc("quranProgress", USER_B, { userId: USER_B, pagesRead: 7, lastUpdated: Timestamp.now() });

    await assertSucceeds(getDocs(collection(testEnv.authenticatedContext(USER_A).firestore(), "quranProgress")));
    await assertFails(getDocs(collection(testEnv.unauthenticatedContext().firestore(), "quranProgress")));
  });
});

const quranChildSpecs = [
  {
    name: "quranMemorization",
    id: (userId: string) => `${userId}_2_1_5`,
    data: (userId: string) => ({
      id: `${userId}_2_1_5`,
      userId,
      surahId: 2,
      surahName: "Al-Baqarah",
      surahTransliteration: "Al-Baqarah",
      fromAyah: 1,
      toAyah: 5,
      status: "not_started",
      memorizedSessions: 0,
      revisionSessions: 0,
      lastMemorizedAt: null,
      lastRevisedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    patch: () => ({ status: "in_progress", updatedAt: serverTimestamp() }),
  },
  {
    name: "quranBookmarks",
    id: (userId: string) => `${userId}_2_3`,
    data: (userId: string) => ({
      id: `${userId}_2_3`,
      userId,
      surahId: 2,
      surahName: "Al-Baqarah",
      surahTransliteration: "Al-Baqarah",
      ayah: 3,
      textPreview: "A short ayah preview",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    patch: () => ({ textPreview: "Updated preview", updatedAt: serverTimestamp() }),
  },
  {
    name: "quranNotes",
    id: (userId: string) => `${userId}_2_3`,
    data: (userId: string) => ({
      id: `${userId}_2_3`,
      userId,
      surahId: 2,
      surahName: "Al-Baqarah",
      surahTransliteration: "Al-Baqarah",
      ayah: 3,
      textPreview: "A short ayah preview",
      note: "Personal reflection",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    patch: () => ({ note: "Updated reflection", updatedAt: serverTimestamp() }),
  },
];

for (const spec of quranChildSpecs) {
  describe(`Firestore emulator: ${spec.name} rules`, () => {
    it("isolates owner documents and owner-scoped queries", async () => {
      const userA = testEnv.authenticatedContext(USER_A).firestore();
      const userB = testEnv.authenticatedContext(USER_B).firestore();
      const ownId = spec.id(USER_A);
      const foreignId = spec.id(USER_B);

      await assertSucceeds(setDoc(doc(userA, spec.name, ownId), spec.data(USER_A)));
      await seedDoc(spec.name, foreignId, spec.data(USER_B));

      await assertSucceeds(getDoc(doc(userA, spec.name, ownId)));
      await assertFails(getDoc(doc(userA, spec.name, foreignId)));
      await assertFails(setDoc(doc(userA, spec.name, foreignId), spec.data(USER_B)));
      await assertFails(getDocs(query(collection(userA, spec.name), where("userId", "==", USER_B))));
      await assertFails(getDocs(collection(userA, spec.name)));

      const ownQuery = await getDocs(query(collection(userA, spec.name), where("userId", "==", USER_A)));
      expect(ownQuery.docs.map((document) => document.id)).toEqual([ownId]);
      await assertFails(getDocs(collection(userB, spec.name)));
    });

    it("keeps userId immutable and deletes owner-only", async () => {
      const ownId = spec.id(USER_A);
      await seedDoc(spec.name, ownId, spec.data(USER_A));
      const userA = testEnv.authenticatedContext(USER_A).firestore();
      const userB = testEnv.authenticatedContext(USER_B).firestore();
      const ref = doc(userA, spec.name, ownId);

      await assertFails(updateDoc(doc(userB, spec.name, ownId), { userId: USER_B }));
      await assertFails(updateDoc(ref, { userId: USER_B }));
      await assertSucceeds(updateDoc(ref, spec.patch()));
      await assertFails(deleteDoc(doc(userB, spec.name, ownId)));
      await assertSucceeds(deleteDoc(ref));
    });
  });
}

describe("Firestore emulator: journal entry rules", () => {
  const EARLIER = "2026-01-01T00:00:00.000Z";
  const LATER = "2026-01-02T00:00:00.000Z";

  function journalData(userId: string, entryId: string, overrides: Record<string, unknown> = {}) {
    return {
      id: entryId,
      userId,
      title: "Daily reflection",
      content: "A private reflection written by the owner.",
      category: "gratitude",
      entryDate: "2026-01-01",
      createdAt: EARLIER,
      updatedAt: EARLIER,
      revision: 1,
      ...overrides,
    };
  }

  it("allows owner creation and rejects injection or forged ownership", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const ref = doc(collection(userA, "journalEntries"));
    const entry = journalData(USER_A, ref.id);

    await assertSucceeds(setDoc(ref, entry));
    expect((await getDoc(ref)).data()).toMatchObject(entry);

    await assertFails(setDoc(doc(collection(userA, "journalEntries")), journalData(USER_A, "injected", { tag: "private" })));
    await assertFails(setDoc(doc(userA, "journalEntries", "foreign"), journalData(USER_B, "foreign")));
    await assertFails(setDoc(doc(userA, "journalEntries", "mismatch"), journalData(USER_A, "different-id")));
    await assertFails(setDoc(doc(collection(userA, "journalEntries")), journalData(USER_A, "stale", { revision: 2 })));
    await assertFails(setDoc(doc(collection(userA, "journalEntries")), journalData(USER_A, "bad-date", { entryDate: "01/01/2026" })));
  });

  it("enforces revision increments and rejects stale or injected updates", async () => {
    const entryId = "entry-1";
    await seedDoc("journalEntries", entryId, journalData(USER_A, entryId));
    const ref = doc(testEnv.authenticatedContext(USER_A).firestore(), "journalEntries", entryId);

    await assertSucceeds(updateDoc(ref, { title: "Revised", updatedAt: LATER, revision: 2 }));
    await assertFails(updateDoc(ref, { title: "Stale", updatedAt: LATER, revision: 2 }));
    await assertFails(updateDoc(ref, { title: "Skipped", updatedAt: LATER, revision: 4 }));
    await assertFails(updateDoc(ref, { title: "Injected", extra: "field", updatedAt: LATER, revision: 3 }));
    await assertFails(updateDoc(ref, { createdAt: "2020-01-01T00:00:00.000Z", updatedAt: LATER, revision: 3 }));
    expect((await getDoc(ref)).data()).toMatchObject({ title: "Revised", revision: 2, createdAt: EARLIER });
  });

  it("keeps journals owner-only for reads, queries, and deletes", async () => {
    await seedDoc("journalEntries", "entry-a", journalData(USER_A, "entry-a"));
    await seedDoc("journalEntries", "entry-b", journalData(USER_B, "entry-b"));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();

    await assertSucceeds(getDoc(doc(userA, "journalEntries", "entry-a")));
    await assertFails(getDoc(doc(userB, "journalEntries", "entry-a")));
    await assertFails(getDoc(doc(admin, "journalEntries", "entry-a")));

    const ownQuery = await getDocs(query(collection(userA, "journalEntries"), where("userId", "==", USER_A)));
    expect(ownQuery.docs.map((document) => document.id)).toEqual(["entry-a"]);
    await assertFails(getDocs(query(collection(userB, "journalEntries"), where("userId", "==", USER_A))));
    await assertFails(getDocs(collection(userA, "journalEntries")));

    await assertFails(deleteDoc(doc(userB, "journalEntries", "entry-a")));
    await assertSucceeds(deleteDoc(doc(userA, "journalEntries", "entry-a")));
  });
});

describe("Firestore emulator: lesson progress rules", () => {
  const lesson = (lessonId: string) => ({
    lessonId,
    completed: true,
    quizScore: 4,
    quizTotal: 5,
    completedAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  });

  it("keeps five pillars progress owner-only", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(userA, "fivePillarsProgress", USER_A);
    const data = {
      userId: USER_A,
      lessons: { "pillar-1": lesson("pillar-1") },
      lastLessonId: "pillar-1",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await assertSucceeds(setDoc(ref, data));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(updateDoc(ref, { lastLessonId: null, updatedAt: serverTimestamp() }));
    await assertFails(getDoc(doc(userB, "fivePillarsProgress", USER_A)));
    await assertFails(getDoc(doc(admin, "fivePillarsProgress", USER_A)));
    await assertFails(setDoc(doc(userB, "fivePillarsProgress", USER_A), data));
    await assertFails(deleteDoc(doc(userB, "fivePillarsProgress", USER_A)));
    await assertFails(getDocs(collection(userA, "fivePillarsProgress")));
    await assertSucceeds(deleteDoc(ref));
  });

  it("keeps structured Islamic learning progress owner-only", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(userA, "islamicLearningProgress", USER_A);
    const data = {
      userId: USER_A,
      lessons: { "track-1-lesson-1": lesson("track-1-lesson-1") },
      lastLessonId: "track-1-lesson-1",
      lastTrackId: "track-1",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await assertSucceeds(setDoc(ref, data));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(updateDoc(ref, { lastTrackId: "track-2", updatedAt: serverTimestamp() }));
    await assertFails(getDoc(doc(userB, "islamicLearningProgress", USER_A)));
    await assertFails(getDoc(doc(admin, "islamicLearningProgress", USER_A)));
    await assertFails(setDoc(doc(userB, "islamicLearningProgress", USER_A), data));
    await assertFails(deleteDoc(doc(userB, "islamicLearningProgress", USER_A)));
    await assertFails(getDocs(collection(userA, "islamicLearningProgress")));
    await assertSucceeds(deleteDoc(ref));
  });

  it("validates and isolates Islamic learning goals", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const ref = doc(userA, "islamicLearningGoals", USER_A);
    const data = {
      userId: USER_A,
      type: "weekly-lessons",
      target: 5,
      enabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await assertSucceeds(setDoc(ref, data));
    await assertSucceeds(updateDoc(ref, { target: 10, enabled: false, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(userA, "islamicLearningGoals", "invalid-type"), { ...data, type: "monthly" }));
    await assertFails(setDoc(doc(userA, "islamicLearningGoals", "invalid-target"), { ...data, target: "five" }));
    await assertFails(setDoc(doc(userA, "islamicLearningGoals", "invalid-enabled"), { ...data, enabled: "yes" }));
    await assertFails(getDoc(doc(userB, "islamicLearningGoals", USER_A)));
    await assertFails(updateDoc(doc(userB, "islamicLearningGoals", USER_A), { target: 99 }));
    await assertFails(deleteDoc(doc(userB, "islamicLearningGoals", USER_A)));
    await assertFails(getDocs(collection(userA, "islamicLearningGoals")));
    await assertSucceeds(deleteDoc(ref));
  });
});

describe("Firestore emulator: Islamic quiz attempt rules", () => {
  function attemptData(userId: string, overrides: Record<string, unknown> = {}) {
    return {
      userId,
      mode: "category",
      category: "aqidah",
      difficulty: "mixed",
      questionIds: ["q1", "q2"],
      answers: [{ questionId: "q1", selectedIndex: 0, correct: true }],
      score: 1,
      total: 2,
      percentage: 50,
      completedAt: "2026-01-01T00:00:00.000Z",
      createdAt: serverTimestamp(),
      ...overrides,
    };
  }

  it("allows owner creation and owner-scoped queries", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const ref = doc(collection(userA, "islamicQuizAttempts"));

    await assertSucceeds(setDoc(ref, attemptData(USER_A)));
    await seedDoc("islamicQuizAttempts", "foreign-attempt", attemptData(USER_B, { createdAt: Timestamp.now() }));

    await assertSucceeds(getDoc(ref));
    await assertFails(getDoc(doc(userB, "islamicQuizAttempts", ref.id)));
    await assertFails(setDoc(doc(collection(userB, "islamicQuizAttempts")), attemptData(USER_A)));

    const ownQuery = await getDocs(query(collection(userA, "islamicQuizAttempts"), where("userId", "==", USER_A)));
    expect(ownQuery.docs.map((document) => document.id)).toEqual([ref.id]);
    await assertFails(getDocs(query(collection(userB, "islamicQuizAttempts"), where("userId", "==", USER_A))));
    await assertFails(getDocs(collection(userA, "islamicQuizAttempts")));
  });

  it("makes attempts append-only for owners and admins", async () => {
    const ref = doc(collection(testEnv.authenticatedContext(USER_A).firestore(), "islamicQuizAttempts"));
    await assertSucceeds(setDoc(ref, attemptData(USER_A)));

    await assertFails(updateDoc(doc(testEnv.authenticatedContext(USER_A).firestore(), "islamicQuizAttempts", ref.id), { score: 2 }));
    await assertFails(deleteDoc(doc(testEnv.authenticatedContext(USER_A).firestore(), "islamicQuizAttempts", ref.id)));
    await assertFails(updateDoc(doc(testEnv.authenticatedContext(ADMIN).firestore(), "islamicQuizAttempts", ref.id), { score: 2 }));
    await assertFails(deleteDoc(doc(testEnv.authenticatedContext(ADMIN).firestore(), "islamicQuizAttempts", ref.id)));
  });
});

describe("Firestore emulator: daily challenge completion rules", () => {
  const DATE_KEY = "2026-01-01";
  const CHALLENGE_ID = "quran-read";
  const completionId = `${USER_A}_${DATE_KEY}_${CHALLENGE_ID}`;

  function completionData(userId: string, overrides: Record<string, unknown> = {}) {
    return {
      userId,
      challengeId: CHALLENGE_ID,
      dateKey: DATE_KEY,
      completedAt: "2026-01-01T12:00:00.000Z",
      timezoneOffsetMinutes: 180,
      ...overrides,
    };
  }

  it("enforces deterministic IDs and the challenge allow-list", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const ref = doc(userA, "dailyChallengeCompletions", completionId);

    await assertSucceeds(setDoc(ref, completionData(USER_A)));
    await assertSucceeds(setDoc(ref, completionData(USER_A)));

    await assertFails(setDoc(doc(userA, "dailyChallengeCompletions", `${USER_A}_2026-01-02_${CHALLENGE_ID}`), completionData(USER_A)));
    await assertFails(setDoc(doc(userA, "dailyChallengeCompletions", `${USER_A}_${DATE_KEY}_unknown`), completionData(USER_A, { challengeId: "unknown" })));

    const missingField = completionData(USER_A) as Record<string, unknown>;
    delete missingField.timezoneOffsetMinutes;
    await assertFails(setDoc(doc(userA, "dailyChallengeCompletions", "missing-field"), missingField));
    await assertFails(setDoc(doc(userA, "dailyChallengeCompletions", "client-time"), completionData(USER_A, { completedAt: Timestamp.now() })));
  });

  it("isolates history queries and denies mutation or deletion", async () => {
    await seedDoc("dailyChallengeCompletions", completionId, completionData(USER_A));
    await seedDoc("dailyChallengeCompletions", `${USER_B}_${DATE_KEY}_${CHALLENGE_ID}`, completionData(USER_B));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(userA, "dailyChallengeCompletions", completionId);

    await assertSucceeds(getDoc(ref));
    await assertFails(getDoc(doc(userB, "dailyChallengeCompletions", completionId)));

    const ownQuery = await getDocs(query(collection(userA, "dailyChallengeCompletions"), where("userId", "==", USER_A)));
    expect(ownQuery.docs.map((document) => document.id)).toEqual([completionId]);
    await assertFails(getDocs(query(collection(userB, "dailyChallengeCompletions"), where("userId", "==", USER_A))));
    await assertFails(getDocs(collection(userA, "dailyChallengeCompletions")));

    await assertFails(updateDoc(ref, { completedAt: "2026-01-02T12:00:00.000Z" }));
    await assertFails(deleteDoc(ref));
    await assertFails(deleteDoc(doc(admin, "dailyChallengeCompletions", completionId)));
  });
});

describe("Firestore emulator: Azkar, prayer, and streak rules", () => {
  it("keeps Azkar progress owner-only", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const ref = doc(userA, "azkarProgress", USER_A);
    const data = { morning: "2026-01-01", salah_2026_01_01: 3, lastUpdated: serverTimestamp() };

    await assertSucceeds(setDoc(ref, data));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(updateDoc(ref, { salah_2026_01_01: 4, lastUpdated: serverTimestamp() }));
    await assertFails(getDoc(doc(userB, "azkarProgress", USER_A)));
    await assertFails(getDoc(doc(admin, "azkarProgress", USER_A)));
    await assertFails(setDoc(doc(userB, "azkarProgress", USER_A), data));
    await assertFails(deleteDoc(doc(userB, "azkarProgress", USER_A)));
    await assertFails(getDocs(collection(userA, "azkarProgress")));
    await assertSucceeds(deleteDoc(ref));
  });

  it("allows authenticated prayer reads but owner-only writes", async () => {
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();
    const ref = doc(userA, "prayerProgress", USER_A);
    const data = { userId: USER_A, completed: { fajr: true }, lastUpdated: serverTimestamp() };

    await assertSucceeds(setDoc(ref, data));
    await assertSucceeds(getDoc(doc(userA, "prayerProgress", USER_A)));
    await assertSucceeds(getDoc(doc(userB, "prayerProgress", USER_A)));
    await assertFails(getDoc(doc(guest, "prayerProgress", USER_A)));
    await assertSucceeds(getDocs(collection(userA, "prayerProgress")));
    await assertFails(getDocs(collection(guest, "prayerProgress")));
    await assertFails(setDoc(doc(userB, "prayerProgress", USER_A), data));
    await assertFails(deleteDoc(doc(userB, "prayerProgress", USER_A)));
    await assertSucceeds(deleteDoc(ref));
  });

  it("makes streaks owner-readable but never client-writable", async () => {
    await seedDoc("streaks", USER_A, { current: 3, longest: 10, lastDate: "2026-01-01" });
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();

    await assertSucceeds(getDoc(doc(userA, "streaks", USER_A)));
    await assertFails(getDoc(doc(userB, "streaks", USER_A)));
    await assertFails(getDocs(collection(userA, "streaks")));

    await assertFails(setDoc(doc(userA, "streaks", "new"), { current: 1 }));
    await assertFails(updateDoc(doc(userA, "streaks", USER_A), { current: 99 }));
    await assertFails(deleteDoc(doc(userA, "streaks", USER_A)));
    await assertFails(updateDoc(doc(admin, "streaks", USER_A), { current: 99 }));
    await assertFails(deleteDoc(doc(admin, "streaks", USER_A)));
  });
});

describe("Firestore emulator: referral rules", () => {
  function referralData(referredUserId: string, referrerUserId: string, overrides: Record<string, unknown> = {}) {
    return {
      referredUserId,
      referrerUserId,
      referralCode: "REFB123",
      rewardPoints: 100,
      status: "awarded",
      timestamp: serverTimestamp(),
      createdAt: serverTimestamp(),
      ...overrides,
    };
  }

  async function seedEligibleReferralUsers(createdAt: Timestamp = Timestamp.now()) {
    await seedDoc("users", USER_A, {
      ...validUser(USER_A),
      referredBy: "REFB123",
      createdAt,
    });
    await seedDoc("users", USER_B, {
      ...validUser(USER_B),
      referralCode: "REFB123",
    });
  }

  it("awards only an eligible new referred user exactly once", async () => {
    await seedEligibleReferralUsers();
    const userA = testEnv.authenticatedContext(USER_A).firestore();

    await assertSucceeds(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_B)));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_B)));
  });

  it("rejects self-referrals, forged IDs, mismatched codes, rewards, and extra fields", async () => {
    await seedEligibleReferralUsers();
    const userA = testEnv.authenticatedContext(USER_A).firestore();

    await assertFails(setDoc(doc(userA, "referrals", "wrong-id"), referralData(USER_A, USER_B)));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_A)));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, "missing-user")));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_B, USER_A)));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_B, { referralCode: "OTHER1" })));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_B, { rewardPoints: 1000 })));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_B, { admin: true })));
  });

  it("rejects legacy accounts and referrals with client timestamps", async () => {
    await seedEligibleReferralUsers(Timestamp.fromMillis(Date.now() - 2 * 24 * 60 * 60 * 1000));
    const userA = testEnv.authenticatedContext(USER_A).firestore();

    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_B)));
    await seedEligibleReferralUsers(Timestamp.fromMillis(Date.now() + 2 * 24 * 60 * 60 * 1000));
    await assertFails(setDoc(doc(userA, "referrals", USER_A), referralData(USER_A, USER_B)));
    await seedEligibleReferralUsers();
    await assertFails(setDoc(
      doc(userA, "referrals", USER_A),
      referralData(USER_A, USER_B, { timestamp: Timestamp.now() }),
    ));
  });

  it("limits reads to involved parties and admins", async () => {
    await seedDoc("referrals", "r1", referralData(USER_A, USER_B, { timestamp: Timestamp.now() }));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const userB = testEnv.authenticatedContext(USER_B).firestore();
    const outsider = testEnv.authenticatedContext("outsider").firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();

    await assertSucceeds(getDoc(doc(userA, "referrals", "r1")));
    await assertSucceeds(getDoc(doc(userB, "referrals", "r1")));
    await assertSucceeds(getDoc(doc(admin, "referrals", "r1")));
    await assertFails(getDoc(doc(outsider, "referrals", "r1")));
    await assertFails(getDoc(doc(guest, "referrals", "r1")));

    await assertSucceeds(getDocs(query(collection(userA, "referrals"), where("referredUserId", "==", USER_A))));
    await assertSucceeds(getDocs(query(collection(userB, "referrals"), where("referrerUserId", "==", USER_B))));
    await assertFails(getDocs(query(collection(outsider, "referrals"), where("referrerUserId", "==", USER_B))));
    await assertFails(getDocs(collection(userA, "referrals")));
  });

  it("allows only admins to modify or delete referrals", async () => {
    await seedDoc("referrals", "r1", referralData(USER_A, USER_B, { timestamp: Timestamp.now() }));
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();

    await assertFails(updateDoc(doc(userA, "referrals", "r1"), { timestamp: Timestamp.now() }));
    await assertFails(deleteDoc(doc(userA, "referrals", "r1")));
    await assertSucceeds(updateDoc(doc(admin, "referrals", "r1"), { timestamp: serverTimestamp() }));
    await assertSucceeds(deleteDoc(doc(admin, "referrals", "r1")));
  });
});

describe("Firestore emulator: leaderboard and legacy analytics rules", () => {
  it("allows authenticated leaderboard reads and admin-only writes", async () => {
    await seedDoc("leaderboard", "entry-a", { userId: USER_A, rank: 1, totalPoints: 100, streak: 5, updatedAt: Timestamp.now() });
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();

    await assertSucceeds(getDoc(doc(userA, "leaderboard", "entry-a")));
    await assertSucceeds(getDocs(collection(userA, "leaderboard")));
    await assertFails(getDoc(doc(guest, "leaderboard", "entry-a")));

    await assertFails(setDoc(doc(userA, "leaderboard", "entry-b"), { userId: USER_B, rank: 2 }));
    await assertFails(updateDoc(doc(userA, "leaderboard", "entry-a"), { totalPoints: 999 }));
    await assertFails(deleteDoc(doc(userA, "leaderboard", "entry-a")));
    await assertSucceeds(setDoc(doc(admin, "leaderboard", "entry-b"), { userId: USER_B, rank: 2, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(admin, "leaderboard", "entry-a"), { totalPoints: 200, updatedAt: serverTimestamp() }));
    await assertSucceeds(deleteDoc(doc(admin, "leaderboard", "entry-b")));
  });

  it("keeps the legacy analytics collection admin-only", async () => {
    const admin = testEnv.authenticatedContext(ADMIN).firestore();
    const userA = testEnv.authenticatedContext(USER_A).firestore();
    const guest = testEnv.unauthenticatedContext().firestore();
    const ref = doc(admin, "analytics", "daily");

    await assertSucceeds(setDoc(ref, { event: "daily_summary", count: 1, generatedAt: serverTimestamp() }));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(getDocs(collection(admin, "analytics")));

    await assertFails(getDoc(doc(userA, "analytics", "daily")));
    await assertFails(getDocs(collection(userA, "analytics")));
    await assertFails(getDoc(doc(guest, "analytics", "daily")));
    await assertFails(setDoc(doc(userA, "analytics", "user"), { count: 1 }));
    await assertFails(setDoc(doc(guest, "analytics", "guest"), { count: 1 }));

    await assertSucceeds(updateDoc(ref, { count: 2 }));
    await assertSucceeds(deleteDoc(ref));
  });
});

describe("Firestore emulator: published content queries", () => {
  function contentData(status: string) {
    return {
      type: "article",
      title: "A short article",
      description: "Description",
      content: "Admin-authored body",
      category: "general",
      coverImageUrl: null,
      reference: "",
      status,
      authorId: ADMIN,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
  }

  function announcementData(status: string) {
    return {
      title: "Announcement",
      body: "In-app message",
      type: "announcement",
      status,
      authorId: ADMIN,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
  }

  beforeEach(async () => {
    await seedDoc("educationalContent", "published", contentData("published"));
    await seedDoc("educationalContent", "draft", contentData("draft"));
    await seedDoc("announcements", "published", announcementData("published"));
    await seedDoc("announcements", "draft", announcementData("draft"));
  });

  it("lets guests query only published educational content", async () => {
    const guest = testEnv.unauthenticatedContext().firestore();
    const published = await getDocs(query(collection(guest, "educationalContent"), where("status", "==", "published")));

    expect(published.docs.map((document) => document.id)).toEqual(["published"]);
    await assertFails(getDocs(query(collection(guest, "educationalContent"), where("status", "==", "draft"))));
    await assertFails(getDocs(collection(guest, "educationalContent")));
  });

  it("lets guests query only published announcements", async () => {
    const guest = testEnv.unauthenticatedContext().firestore();
    const published = await getDocs(query(collection(guest, "announcements"), where("status", "==", "published")));

    expect(published.docs.map((document) => document.id)).toEqual(["published"]);
    await assertFails(getDocs(query(collection(guest, "announcements"), where("status", "==", "draft"))));
    await assertFails(getDocs(collection(guest, "announcements")));
  });

  it("lets admins query published, draft, and archived content", async () => {
    const admin = testEnv.authenticatedContext(ADMIN).firestore();

    await assertSucceeds(getDocs(collection(admin, "educationalContent")));
    await assertSucceeds(getDocs(query(collection(admin, "educationalContent"), where("status", "==", "draft"))));
    await assertSucceeds(getDocs(collection(admin, "announcements")));
    await assertSucceeds(getDocs(query(collection(admin, "announcements"), where("status", "==", "draft"))));

    const allContent = await getDocs(collection(admin, "educationalContent"));
    expect(allContent.docs.map((document) => document.id).sort()).toEqual(["draft", "published"]);
  });
});
