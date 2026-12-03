import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function source(relativePath: string): string {
  return readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8");
}

const rules = source("../../firestore.rules");
const postsBlock = rules.slice(
  rules.indexOf("match /posts/{postId} {"),
  rules.indexOf("// Comments subcollection"),
);
const likesBlock = rules.slice(
  rules.indexOf("match /posts/{postId}/likes/{likeId} {"),
  rules.indexOf("// Phase 5.4: append-only reports"),
);
const reportsBlock = rules.slice(
  rules.indexOf("match /postReports/{reportId} {"),
  rules.indexOf("// Quran goals collection"),
);

describe("Phase 5.4 community rules source guards", () => {
  it("requires a strict post schema, server timestamp and validated content", () => {
    expect(rules).toContain("function isValidPostContent");
    expect(postsBlock).toContain("request.resource.data.authorId == request.auth.uid");
    expect(postsBlock).toContain("keys().hasOnly(['author', 'authorId', 'content', 'timestamp', 'comments'])");
    expect(postsBlock).toContain("request.resource.data.timestamp == request.time");
    expect(postsBlock).toContain("request.resource.data.comments == []");
    expect(postsBlock).toContain("isValidPostContent(request.resource.data.content)");
    expect(postsBlock).not.toContain("likeCount");
  });

  it("validates owner edits and appended comments", () => {
    expect(postsBlock).toContain("affectedKeys().hasOnly(['content'])");
    expect(postsBlock).toContain("isValidCommunityComment(request.resource.data.comments");
    expect(postsBlock).toContain("request.resource.data.comments.size() <= 300");
  });

  it("makes likes one-per-user and non-editable with no client counter", () => {
    expect(likesBlock).toContain("likeId == request.auth.uid");
    expect(likesBlock).toContain("request.resource.data.userId == request.auth.uid");
    expect(likesBlock).toContain("request.resource.data.createdAt == request.time");
    expect(likesBlock).toContain("allow update: if false");
    expect(likesBlock).toContain("allow delete: if isOwner(likeId)");
  });

  it("makes reports append-only for clients and admin-controlled for moderation", () => {
    expect(reportsBlock).toContain("reportId == request.resource.data.postId + '_' + request.auth.uid");
    expect(reportsBlock).toContain("request.resource.data.status == 'open'");
    expect(reportsBlock).toContain("request.resource.data.reporterId == request.auth.uid");
    expect(reportsBlock).toContain("request.resource.data.reason in ['spam', 'abuse', 'inappropriate', 'other']");
    expect(reportsBlock).toContain("affectedKeys().hasOnly(['status', 'reviewedBy', 'reviewedAt', 'resolution'])");
    expect(reportsBlock).toContain("allow update: if isAdmin()");
    expect(reportsBlock).toContain("allow delete: if isAdmin()");
  });

  it("keeps the deny-all fallback", () => {
    expect(rules).toContain("match /{document=**} {\n      allow read, write: if false;");
  });
});
