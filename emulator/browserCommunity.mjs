import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { createServer } from "vite";

process.env.VITE_USE_FIREBASE_EMULATORS = "true";

const BASE_URL = "http://127.0.0.1:5183";
const USER_A = { email: "community-user-a@example.test", password: "EmulatorPass123!" };
const USER_B = { email: "community-user-b@example.test", password: "EmulatorPass123!" };
const POST_TEXT = `Emulator verification ${Date.now()}`;
const EDITED_TEXT = `${POST_TEXT} edited`;
const REPORT_DETAILS = "Automated emulator verification";
const FIRESTORE_EMULATOR_ROUTE = /127\.0\.0\.1:8080/;
const FIRESTORE_RULES_URL = "http://127.0.0.1:8080/emulator/v1/projects/demo-goldenakhira:securityRules";
const FIRESTORE_DOCUMENTS_URL = "http://127.0.0.1:8080/v1/projects/demo-goldenakhira/databases/(default)/documents";
const FEED_DENY_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`;

// Temporary diagnostic: approximates production rules before the Phase 6
// collections were added. Those collections fall through to deny-all.
const LEGACY_PHASE6_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAuthenticated() { return request.auth != null; }
    function isOwner(userId) { return isAuthenticated() && request.auth.uid == userId; }
    function isAdmin() {
      return isAuthenticated() &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow create: if isOwner(userId);
      allow update: if isOwner(userId) && request.resource.data.role == resource.data.role;
      allow delete: if isAdmin();
    }
    match /posts/{postId} {
      allow read: if isAuthenticated();
      allow create, update, delete: if isAuthenticated();
    }
    match /postReports/{reportId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated();
      allow update: if isAdmin();
    }
    match /analytics/{document=**} {
      allow read, write: if isAdmin();
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`;

const originalRules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");

let passCount = 0;
function pass(label) {
  passCount += 1;
  console.log(`PASS ${label}`);
}

async function setFirestoreRules(content) {
  const response = await fetch(FIRESTORE_RULES_URL, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ignore_errors: true,
      rules: { files: [{ name: "security.rules", content }] },
    }),
  });
  assert.equal(response.status, 200, `rule update failed with HTTP ${response.status}`);
}

/**
 * Emulator-only trusted provisioning. The real app has no promotion path; this
 * test writes the role through the Firestore emulator owner credential, which
 * stands in for an out-of-band console/Admin SDK operator.
 */
async function provisionAdmin(uid) {
  const response = await fetch(`${FIRESTORE_DOCUMENTS_URL}/users/${uid}?updateMask.fieldPaths=role`, {
    method: "PATCH",
    headers: { "content-type": "application/json", Authorization: "Bearer owner" },
    body: JSON.stringify({ fields: { role: { stringValue: "admin" } } }),
  });
  assert.equal(response.status, 200, `admin provisioning failed with HTTP ${response.status}`);
}

const server = await createServer({
  configFile: "vite.config.ts",
  server: { host: "127.0.0.1", port: 5183, strictPort: true },
  logLevel: "error",
});
await server.listen();

let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
    headless: true,
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({ permissions: ["notifications"] });
  const page = await context.newPage();

  page.on("pageerror", (error) => console.error(`BROWSER PAGE ERROR: ${error.message}`));

  async function assertAdminControls(label, expected = []) {
    const labels = await page.locator("button, a").evaluateAll((nodes) => nodes
      .map((node) => (node.textContent || "").trim().replace(/\s+/g, " "))
      .filter(Boolean));
    for (const forbidden of ["Not measurable", "غير قابل للقياس"]) {
      assert.ok(!labels.some((value) => value.includes(forbidden)), `${label}: "${forbidden}" used as a control label`);
    }
    for (const item of expected) {
      assert.ok(labels.some((value) => value.includes(item)), `${label}: missing control label "${item}"`);
    }
  }

  async function probe(name, args = []) {
    return page.evaluate(async ({ modulePath, name, args }) => {
      const module = await import(modulePath);
      return module[name](...args);
    }, { modulePath: "/src/lib/emulatorProbe.ts", name, args });
  }

  async function auth(name, email, password) {
    return page.evaluate(async ({ name, email, password }) => {
      const module = await import("/src/lib/emulatorAuth.ts");
      if (name === "signOut") return module.emulatorSignOut();
      const credential = name === "signUp"
        ? await module.emulatorSignUp(email, password)
        : await module.emulatorSignIn(email, password);
      return credential.user.uid;
    }, { name, email, password });
  }

  async function waitForAuthUid(expected) {
    await page.waitForFunction(async (expectedUid) => {
      const module = await import("/src/lib/emulatorProbe.ts");
      return module.emulatorProbeState().uid === expectedUid;
    }, expected, { timeout: 15_000 });
  }

  async function waitForProfile(uid) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if (await probe("readUser", [uid])) return;
      await page.waitForTimeout(100);
    }
    throw new Error(`Profile for ${uid} was not created`);
  }

  async function waitForComposer() {
    const composer = page.locator('[data-testid="community-composer"]');
    await composer.waitFor({ state: "visible", timeout: 15_000 });
    await page.waitForFunction(() => {
      const input = document.querySelector('[data-testid="community-composer"]');
      return input && !input.disabled;
    }, null, { timeout: 15_000 });
  }

  function postCard(text) {
    return page.locator('[data-testid="community-post"]').filter({ hasText: text }).first();
  }

  async function waitForPost(text) {
    await postCard(text).waitFor({ state: "visible", timeout: 15_000 });
  }

  async function waitForPostId(text) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const id = await probe("findPostIdByContent", [text]);
      if (id) return id;
      await page.waitForTimeout(100);
    }
    throw new Error(`Post containing ${text} was not found`);
  }

  async function waitForReport(reportId) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const report = await probe("readReport", [reportId]);
      if (report) return report;
      await page.waitForTimeout(100);
    }
    throw new Error(`Report ${reportId} was not found`);
  }

  async function waitForProbeValue(name, args, predicate) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const value = await probe(name, args);
      if (predicate(value)) return value;
      await page.waitForTimeout(100);
    }
    throw new Error(`${name} did not reach the expected value`);
  }

  async function addComment(text, comment) {
    const card = postCard(text);
    await card.getByRole("button", { name: "Add comment" }).click();
    await card.getByPlaceholder("Write a comment...").fill(comment);
    await card.getByRole("button", { name: "Post", exact: true }).click();
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const post = await probe("readPost", [postId]);
      if (post?.comments?.some((item) => item.text === comment)) return;
      await page.waitForTimeout(100);
    }
    throw new Error(`Comment ${comment} was not persisted`);
  }

  async function waitForLikeState(text, pressed, count) {
    await page.waitForFunction(({ text, pressed, count }) => {
      const card = Array.from(document.querySelectorAll('[data-testid="community-post"]'))
        .find((element) => element.textContent?.includes(text));
      const button = card?.querySelector('[data-testid="community-like"]');
      return button?.getAttribute("aria-pressed") === String(pressed)
        && button.textContent?.trim().startsWith(`${count} `);
    }, { text, pressed, count }, { timeout: 15_000 });
  }

  async function signInAs(email, password) {
    await auth("signIn", email, password);
    const state = await probe("emulatorProbeState");
    await waitForAuthUid(state.uid);
    await page.goto(`${BASE_URL}/community`, { waitUntil: "domcontentloaded" });
    await waitForComposer();
  }

  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  const state = await probe("emulatorProbeState");
  assert.equal(state.projectId, "demo-goldenakhira");
  pass("app is connected only to the demo Firebase project");

  assert.ok(await page.locator('[dir="ltr"]').count() > 0);

  const uidA = await auth("signUp", USER_A.email, USER_A.password);
  await waitForAuthUid(uidA);
  await waitForProfile(uidA);
  await auth("signOut");
  await waitForAuthUid(null);

  const uidB = await auth("signUp", USER_B.email, USER_B.password);
  await waitForAuthUid(uidB);
  await waitForProfile(uidB);
  await auth("signOut");
  await waitForAuthUid(null);
  pass("two separate authenticated emulator users were created");

  // Loading state with a deliberately delayed Firestore response.
  let delayFirestoreResponses = true;
  await page.route(FIRESTORE_EMULATOR_ROUTE, async (route) => {
    if (delayFirestoreResponses) await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await auth("signIn", USER_A.email, USER_A.password);
  await page.goto(`${BASE_URL}/community`, { waitUntil: "domcontentloaded" });
  await page.locator('[data-testid="community-loading"]').waitFor({ state: "visible", timeout: 15_000 });
  await waitForComposer();
  await page.getByPlaceholder("Share something with the community...").waitFor({ state: "visible" });
  pass("English layout rendered with LTR direction and localized composer");
  delayFirestoreResponses = false;
  pass("loading state rendered before the delayed feed resolved");

  await page.locator('[data-testid="community-empty"]').waitFor({ state: "visible" });
  pass("empty feed state rendered for the signed-in user");

  await page.locator('[data-testid="community-composer"]').fill(POST_TEXT);
  await page.locator('[data-testid="community-submit"]').click();
  await waitForPost(POST_TEXT);
  const postId = await waitForPostId(POST_TEXT);
  pass("User A created a post through the authenticated UI");

  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForComposer();
  await waitForPost(POST_TEXT);
  pass("post persisted and appeared after refresh");

  await postCard(POST_TEXT).locator('[data-testid="community-edit"]').click();
  const editBox = postCard(POST_TEXT).locator("textarea").first();
  await editBox.fill(EDITED_TEXT);
  await page.locator('[data-testid="community-save"]').click();
  await page.waitForFunction((text) => {
    const card = Array.from(document.querySelectorAll('[data-testid="community-post"]'))
      .find((element) => element.textContent?.includes(text));
    return Boolean(card && !card.querySelector("textarea"));
  }, EDITED_TEXT, { timeout: 15_000 });
  const editedPost = await probe("readPost", [postId]);
  assert.equal(editedPost.content, EDITED_TEXT);
  pass("User A edited the post through the authenticated UI");

  await auth("signOut");
  await waitForAuthUid(null);
  await signInAs(USER_B.email, USER_B.password);
  await waitForPost(EDITED_TEXT);
  assert.equal(await postCard(EDITED_TEXT).locator('[data-testid="community-edit"]').count(), 0);
  assert.equal(await postCard(EDITED_TEXT).locator('[data-testid="community-delete"]').count(), 0);
  assert.equal(await probe("attemptDirectPostEdit", [postId, "unauthorized edit"]), "denied");
  assert.equal(await probe("attemptDirectPostDelete", [postId]), "denied");
  pass("User B could not edit or delete User A's post in UI or through rules");

  await addComment(EDITED_TEXT, "First comment from User B");
  await postCard(EDITED_TEXT).locator('button[aria-label*="comments"]').click();
  await postCard(EDITED_TEXT).getByText("First comment from User B").waitFor({ state: "visible" });
  pass("User B added and displayed a comment on User A's post");

  await postCard(EDITED_TEXT).locator('[data-testid="community-like"]').click();
  await waitForLikeState(EDITED_TEXT, true, 1);
  let likes = await probe("readLikes", [postId]);
  assert.equal(likes.count, 1);
  assert.deepEqual(likes.userIds, [uidB]);
  pass("User B liked the post and like count matched the like document");

  await auth("signOut");
  await waitForAuthUid(null);
  await signInAs(USER_A.email, USER_A.password);
  await waitForPost(EDITED_TEXT);
  await addComment(EDITED_TEXT, "Second comment from User A");
  const commentsAfterSecond = (await probe("readPost", [postId])).comments;
  assert.equal(commentsAfterSecond.length, 2);
  assert.deepEqual(commentsAfterSecond.map((item) => item.authorId).sort(), [uidA, uidB].sort());
  await postCard(EDITED_TEXT).locator('button[aria-label*="comments"]').click();
  await postCard(EDITED_TEXT).getByText("Second comment from User A").waitFor({ state: "visible" });
  pass("User A appended a second comment and both comments remained visible");

  await postCard(EDITED_TEXT).locator('[data-testid="community-like"]').click();
  await waitForLikeState(EDITED_TEXT, true, 2);
  likes = await probe("readLikes", [postId]);
  assert.equal(likes.count, 2);
  assert.deepEqual(likes.userIds, [uidA, uidB].sort());
  pass("User A liked the post and derived count matched both like documents");

  assert.equal(await probe("attemptDuplicateLike", [postId, uidA]), "denied");
  pass("duplicate like write was rejected by the rules");

  await postCard(EDITED_TEXT).locator('[data-testid="community-like"]').click();
  await waitForLikeState(EDITED_TEXT, false, 1);
  likes = await probe("readLikes", [postId]);
  assert.equal(likes.count, 1);
  assert.deepEqual(likes.userIds, [uidB]);
  pass("User A unliked the post and the count followed the deleted like document");

  await auth("signOut");
  await waitForAuthUid(null);
  await signInAs(USER_B.email, USER_B.password);
  await waitForPost(EDITED_TEXT);
  await postCard(EDITED_TEXT).locator('[data-testid="community-like"]').click();
  await waitForLikeState(EDITED_TEXT, false, 0);
  likes = await probe("readLikes", [postId]);
  assert.equal(likes.count, 0);
  pass("User B unliked the post and the feed returned to zero likes");

  await postCard(EDITED_TEXT).locator('[data-testid="community-report"]').click();
  await page.getByPlaceholder("Details (optional)").fill(REPORT_DETAILS);
  await page.getByRole("button", { name: "Send report" }).click();
  await page.locator('[data-testid="community-confirm"]').click();
  const reportId = `${postId}_${uidB}`;
  const report = await waitForReport(reportId);
  assert.equal(report.status, "open");
  assert.equal(report.reporterId, uidB);
  assert.equal(report.reason, "spam");
  assert.equal(report.details, REPORT_DETAILS);
  assert.equal(await probe("attemptStatusChange", [reportId]), "denied");
  pass("User B's report was stored with status open and status changes were denied");

  await auth("signOut");
  await waitForAuthUid(null);
  await signInAs(USER_A.email, USER_A.password);
  await waitForPost(EDITED_TEXT);
  assert.equal(await probe("attemptForeignReportRead", [reportId]), "denied");
  pass("ordinary user could not read another user's private report data");

  await postCard(EDITED_TEXT).locator('[data-testid="community-delete"]').click();
  await page.locator('[data-testid="community-confirm"]').click();
  await postCard(EDITED_TEXT).waitFor({ state: "detached", timeout: 15_000 });
  assert.equal(await probe("readPost", [postId]), null);
  await page.locator('[data-testid="community-empty"]').waitFor({ state: "visible" });
  pass("User A deleted the post and the feed returned to the empty state");

  // Error and retry states: temporarily load rules that deny post reads into
  // the Firestore emulator so the authenticated feed read is genuinely rejected,
  // then restore the real rules before clicking Retry. User-profile reads stay
  // allowed so the authenticated route can mount while the feed fails.
  try {
    await setFirestoreRules(FEED_DENY_RULES);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="community-error"]').waitFor({ state: "visible", timeout: 15_000 });
  } finally {
    await setFirestoreRules(originalRules);
  }
  pass("error state rendered when emulator rules denied feed reads");

  await page.locator('[data-testid="community-retry"]').click();
  await page.locator('[data-testid="community-error"]').waitFor({ state: "detached", timeout: 15_000 });
  await page.locator('[data-testid="community-empty"]').waitFor({ state: "visible", timeout: 15_000 });
  pass("retry recovered the feed after the real rules were restored");

  // Arabic RTL layout.
  await page.evaluate(() => localStorage.setItem("app-lang", "ar"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForComposer();
  assert.ok(await page.locator('[dir="rtl"]').count() > 0);
  await page.getByPlaceholder("شارك شيئاً مع المجتمع...").waitFor({ state: "visible" });
  pass("Arabic layout rendered with RTL direction and localized composer");

  // Unified notification settings: shared browser permission, existing prayer
  // panel, and local-only preferences persisted without Firestore writes.
  await page.goto(`${BASE_URL}/profile`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("profile-notifications-link").click();
  await page.getByTestId("notifications-page").waitFor({ state: "visible", timeout: 15_000 });
  assert.ok(await page.locator('[dir="rtl"]').count() > 0);
  await page.getByText("الإشعارات").first().waitFor({ state: "visible" });
  assert.equal((await page.getByTestId("notification-permission-status").textContent())?.trim(), "مسموح");
  assert.ok(await page.getByTestId("prayer-reminder-settings").count() > 0);
  pass("Arabic notification settings rendered with RTL and the existing prayer panel");

  await page.evaluate(() => localStorage.setItem("app-lang", "en"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByTestId("notifications-page").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByRole("heading", { name: "Notifications" }).waitFor({ state: "visible" });
  assert.equal((await page.getByTestId("notification-permission-status").textContent())?.trim(), "Allowed");

  const masterSwitch = page.getByTestId("notifications-master-switch");
  assert.equal(await masterSwitch.getAttribute("aria-checked"), "false");
  await masterSwitch.click();
  await page.waitForFunction(() => (
    document.querySelector('[data-testid="notifications-master-switch"]')?.getAttribute("aria-checked") === "true"
  ), null, { timeout: 15_000 });
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("unified-notifications-preferences-v1");
    return raw ? JSON.parse(raw).enabled === true : false;
  }, null, { timeout: 15_000 });
  pass("English notification settings enabled the master switch and persisted the preference");

  await page.getByTestId("quiet-hours-switch").click();
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("unified-notifications-preferences-v1");
    return raw ? JSON.parse(raw).quietHours.enabled === true : false;
  }, null, { timeout: 15_000 });
  pass("quiet-hours preference was enabled and stored locally");

  await page.getByTestId("daily-challenge-switch").click();
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("unified-notifications-preferences-v1");
    return raw ? JSON.parse(raw).dailyChallenge.enabled === true : false;
  }, null, { timeout: 15_000 });
  const savedPreferences = await page.evaluate(() => JSON.parse(
    localStorage.getItem("unified-notifications-preferences-v1") || "{}",
  ));
  assert.equal(savedPreferences.enabled, true);
  assert.equal(savedPreferences.quietHours.enabled, true);
  assert.equal(savedPreferences.dailyChallenge.enabled, true);
  pass("daily challenge reminder preference was stored without any privileged record");

  // Phase 6: admin dashboard, privacy, publishing, and in-app announcements.
  const FEEDBACK_SUBJECT = `Browser feedback ${Date.now()}`;
  const DRAFT_TITLE = `Draft article ${Date.now()}`;
  const PUBLISHED_TITLE = `Published article ${Date.now()}`;
  const DRAFT_ANN_TITLE = `Draft notice ${Date.now()}`;
  const PUBLISHED_ANN_TITLE = `Published notice ${Date.now()}`;

  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-forbidden").waitFor({ state: "visible", timeout: 15_000 });
  assert.equal(await page.getByTestId("admin-layout").count(), 0);
  pass("non-admin was blocked from /admin by the UI gate");

  assert.equal(await probe("attemptRoleEscalation"), "denied");
  assert.equal((await probe("readUser", [uidA])).role, "user");
  pass("user could not promote the trusted role through Firestore rules");

  await page.goto(`${BASE_URL}/feedback`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("feedback-composer").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("feedback-category").selectOption("content_correction");
  await page.getByTestId("feedback-subject").fill(FEEDBACK_SUBJECT);
  await page.getByTestId("feedback-message").fill("Please review a wording detail in an educational article.");
  await page.getByTestId("feedback-submit").click();
  await page.locator('[data-testid="feedback-item"]').filter({ hasText: FEEDBACK_SUBJECT }).first()
    .waitFor({ state: "visible", timeout: 15_000 });
  const feedbackId = await waitForProbeValue("findFeedbackIdBySubject", [FEEDBACK_SUBJECT, uidA], Boolean);
  const submittedFeedback = await probe("readFeedback", [feedbackId]);
  assert.equal(submittedFeedback.userId, uidA);
  assert.equal(submittedFeedback.category, "content_correction");
  assert.equal(submittedFeedback.status, "new");
  pass("authenticated user submitted bounded feedback through the UI");

  await auth("signOut");
  await waitForAuthUid(null);
  const uidB2 = await auth("signIn", USER_B.email, USER_B.password);
  await waitForAuthUid(uidB2);
  assert.equal(await probe("attemptFeedbackRead", [feedbackId]), "denied");
  assert.equal(await probe("attemptInternalNotesRead", [feedbackId]), "denied");
  pass("another user could not read the feedback or its admin-only notes");

  // Out-of-band trusted provisioning, emulator-only. No in-app promotion path exists.
  await provisionAdmin(uidA);
  const provisioned = await waitForProbeValue("readUser", [uidA], (user) => user?.role === "admin");
  assert.equal(provisioned.role, "admin");
  await auth("signOut");
  await waitForAuthUid(null);
  const adminUid = await auth("signIn", USER_A.email, USER_A.password);
  await waitForAuthUid(adminUid);
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-layout").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-overview").waitFor({ state: "visible", timeout: 15_000 });
  pass("out-of-band provisioned admin accessed the protected dashboard");

  // Regression check: simulate production rules that have not yet added the
  // Phase 6 collections. Reads must fail with permission-denied, while
  // independently authorized sections must keep working.
  await setFirestoreRules(LEGACY_PHASE6_RULES);
  try {
    const legacyDiagnostics = await page.evaluate(async (uid) => {
      const adminApi = await import("/src/lib/adminDataService.ts");
      const feedbackApi = await import("/src/lib/feedbackService.ts");
      const contentApi = await import("/src/lib/educationalContentService.ts");
      const probeApi = await import("/src/lib/emulatorProbe.ts");
      const checks = [
        ["users/{uid}.role", () => probeApi.readUser(uid)],
        ["listAdminUsers", adminApi.listAdminUsers],
        ["listAnalyticsEvents", adminApi.listAnalyticsEvents],
        ["listReports", adminApi.listReports],
        ["listPostsForModeration", adminApi.listPostsForModeration],
        ["listAllFeedback", feedbackApi.listAllFeedback],
        ["listAllContent", contentApi.listAllContent],
        ["listAnnouncements", adminApi.listAnnouncements],
        ["listPublishedAnnouncements", adminApi.listPublishedAnnouncements],
        ["listMyFeedback", () => feedbackApi.listMyFeedback(uid)],
      ];
      const results = [];
      for (const [name, call] of checks) {
        try {
          const value = await call();
          results.push({ name, ok: true, value: Array.isArray(value) ? `array(${value.length})` : value });
        } catch (error) {
          results.push({ name, ok: false, code: error?.code ?? null, message: error?.message ?? String(error) });
        }
      }
      return results;
    }, uidA);
    const byName = new Map(legacyDiagnostics.map((item) => [item.name, item]));

    const roleRow = byName.get("users/{uid}.role");
    assert.equal(roleRow?.ok, true);
    assert.equal(roleRow?.value?.role, "admin");
    for (const name of ["listAdminUsers", "listReports", "listPostsForModeration"]) {
      assert.equal(byName.get(name)?.ok, true, `${name} should not depend on Phase 6 rules`);
    }
    for (const name of [
      "listAnalyticsEvents", "listAllFeedback", "listAllContent",
      "listAnnouncements", "listPublishedAnnouncements", "listMyFeedback",
    ]) {
      const row = byName.get(name);
      assert.equal(row?.ok, false, `${name} should be denied without Phase 6 rules`);
      assert.equal(row?.code, "permission-denied", `${name} error code`);
      assert.match(row?.message ?? "", /false for 'list'/);
    }
    pass("undeployed Phase 6 rules produced exact permission-denied list failures");

    const consoleErrors = [];
    const onConsole = (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    };
    page.on("console", onConsole);
    for (const [name, route, testId, shouldShow] of [
      ["overview", "/admin", "admin-overview-partial-error", true],
      ["analytics", "/admin/analytics", "admin-analytics-error", true],
      ["users", "/admin/users", "admin-users-activity-error", true],
      ["feedback", "/admin/feedback", "admin-feedback-error", true],
      ["content", "/admin/content", "admin-content-error", true],
      ["moderation", "/admin/moderation", "admin-moderation-error", false],
      ["announcements", "/admin/announcements", "admin-announcements-error", true],
    ]) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
      let visible = false;
      try {
        await page.getByTestId(testId).waitFor({ state: "visible", timeout: 5_000 });
        visible = true;
      } catch { /* expected for independent sections */ }
      assert.equal(visible, shouldShow, `${name} legacy-rules UI state`);
      if (name === "analytics") {
        const text = await page.getByTestId(testId).textContent();
        assert.ok(text?.includes("Access denied by Firestore rules."), "analytics should explain rule deployment");
      }
    }
    page.off("console", onConsole);
    assert.deepEqual(consoleErrors, [], "no uncaught page errors under legacy rules");
    pass("Phase 6 sections showed actionable rule errors while independent sections stayed usable");

    await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
    // The partial-error card renders only after all sources settle, so this
    // wait also guarantees the metric values are no longer "Loading...".
    await page.getByTestId("admin-overview-partial-error").waitFor({ state: "visible", timeout: 15_000 });
    const metricValue = async (testId) =>
      (await page.getByTestId(testId).locator("p").nth(1).textContent())?.trim();
    assert.notEqual(await metricValue("admin-overview-users"), "Unavailable");
    assert.notEqual(await metricValue("admin-overview-reports"), "Unavailable");
    assert.equal(await metricValue("admin-overview-events"), "Unavailable");
    pass("overview showed available counts and marked only denied sources unavailable");

    await page.goto(`${BASE_URL}/admin/users`, { waitUntil: "domcontentloaded" });
    await page.getByTestId("admin-user-row").first().waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await page.getByTestId("admin-users-error").count(), 0);
    assert.equal(await page.getByTestId("admin-users-activity-error").count(), 1);
    pass("user directory stayed available when analytics activity was denied");
  } finally {
    await setFirestoreRules(originalRules);
  }

  await assertAdminControls("English overview", ["Overview", "Analytics", "Users", "Feedback", "Education", "Moderation", "Announcements"]);

  await page.goto(`${BASE_URL}/admin/users`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-users").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-user-row").first().waitFor({ state: "visible", timeout: 15_000 });
  await assertAdminControls("English users", ["Users", "Feedback", "Moderation"]);
  pass("user directory rendered with action labels and no measurement message on controls");

  await page.goto(`${BASE_URL}/admin/feedback`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-feedback-detail").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-feedback-status").selectOption("reviewing");
  await waitForProbeValue("readFeedback", [feedbackId], (item) => item?.status === "reviewing");
  await page.getByTestId("admin-feedback-note").fill("Private admin note");
  await page.getByTestId("admin-feedback-add-note").click();
  await waitForProbeValue("countInternalNotes", [feedbackId], (count) => count === 1);
  await page.getByTestId("admin-internal-note").filter({ hasText: "Private admin note" }).first()
    .waitFor({ state: "visible", timeout: 15_000 });
  pass("admin reviewed feedback and stored a note in the admin-only subcollection");
  await assertAdminControls("English feedback", ["Save", "Add internal note"]);

  const existingReport = await waitForProbeValue("readReport", [reportId], Boolean);
  assert.equal(existingReport.status, "open");
  await page.goto(`${BASE_URL}/admin/moderation`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-report-item").first().waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-report-decision-reviewed").click();
  await waitForProbeValue("readReport", [reportId], (item) => item?.status === "reviewed");
  pass("admin recorded a moderation decision on an open report");
  await assertAdminControls("English moderation", ["Reviewed", "Dismissed", "Action taken"]);

  await page.goto(`${BASE_URL}/admin/content`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-content").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-content-title").fill(DRAFT_TITLE);
  await page.getByTestId("admin-content-description").fill("Draft description");
  await page.getByTestId("admin-content-body").fill("Draft body with no religious claim.");
  await page.getByTestId("admin-content-save-draft").click();
  const draftId = await waitForProbeValue("findContentIdByTitle", [DRAFT_TITLE], Boolean);
  assert.equal((await probe("attemptContentRead", [draftId])), "allowed");
  await page.getByTestId("admin-content-reset").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-content-reset").click();
  await page.getByTestId("admin-content-title").fill(PUBLISHED_TITLE);
  await page.getByTestId("admin-content-description").fill("Published description");
  await page.getByTestId("admin-content-body").fill("Published body with no religious claim.");
  await page.getByTestId("admin-content-publish").click();
  const publishedId = await waitForProbeValue("findContentIdByTitle", [PUBLISHED_TITLE], Boolean);
  assert.notEqual(publishedId, draftId);
  pass("admin saved a draft and published separate educational content");
  await assertAdminControls("English educational content", ["Save draft", "Publish", "Preview"]);

  await page.goto(`${BASE_URL}/admin/announcements`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-announcements").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-announcement-title").fill(DRAFT_ANN_TITLE);
  await page.getByTestId("admin-announcement-body").fill("Draft notice body");
  await page.getByTestId("admin-announcement-save-draft").click();
  const draftAnnouncementId = await waitForProbeValue("findAnnouncementIdByTitle", [DRAFT_ANN_TITLE], Boolean);
  await page.getByTestId("admin-announcement-title").fill(PUBLISHED_ANN_TITLE);
  await page.getByTestId("admin-announcement-body").fill("Published notice body");
  await page.getByTestId("admin-announcement-publish").click();
  const publishedAnnouncementId = await waitForProbeValue("findAnnouncementIdByTitle", [PUBLISHED_ANN_TITLE], Boolean);
  assert.notEqual(publishedAnnouncementId, draftAnnouncementId);
  pass("admin saved a draft announcement and published a separate in-app notice");
  await assertAdminControls("English announcements", ["Save draft", "Publish"]);

  await page.goto(`${BASE_URL}/admin/analytics`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-analytics").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByTestId("admin-analytics-definitions").waitFor({ state: "visible", timeout: 15_000 });
  assert.ok(await page.getByTestId("metric-page-views").count() > 0);
  pass("admin analytics rendered measured metrics and metric definitions");
  await assertAdminControls("English analytics", ["Analytics", "Users", "Moderation"]);
  assert.ok(await page.getByTestId("admin-analytics-definitions").getByText("Not measurable").count() > 0,
    "analytics definitions must keep the measurement limitation out of controls");
  pass("measurement limitation stayed in analytics definitions, not on buttons");

  await auth("signOut");
  await waitForAuthUid(null);
  assert.equal(await probe("attemptContentRead", [draftId]), "denied");
  assert.equal(await probe("attemptContentRead", [publishedId]), "allowed");
  assert.equal(await probe("attemptAnnouncementRead", [draftAnnouncementId]), "denied");
  assert.equal(await probe("attemptAnnouncementRead", [publishedAnnouncementId]), "allowed");
  pass("guests could read only published content and announcements through the rules");

  await page.goto(`${BASE_URL}/education`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("education-list").waitFor({ state: "visible", timeout: 15_000 });
  assert.ok(await page.getByText(PUBLISHED_TITLE).count() > 0);
  assert.equal(await page.getByText(DRAFT_TITLE).count(), 0);
  await page.getByTestId("announcement-item").filter({ hasText: PUBLISHED_ANN_TITLE }).first()
    .waitFor({ state: "visible", timeout: 15_000 });
  assert.equal(await page.getByTestId("announcement-item").filter({ hasText: DRAFT_ANN_TITLE }).count(), 0);
  pass("public education page showed published content and notices but no drafts");

  await page.goto(`${BASE_URL}/education/${draftId}`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("education-unavailable").waitFor({ state: "visible", timeout: 15_000 });
  pass("direct navigation to a draft article showed an unavailable state");

  await auth("signIn", USER_A.email, USER_A.password);
  await waitForAuthUid(uidA);
  await page.evaluate(() => localStorage.setItem("app-lang", "ar"));
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-layout").waitFor({ state: "visible", timeout: 15_000 });
  assert.ok(await page.locator('[dir="rtl"]').count() > 0);
  await page.getByText("لوحة الإدارة").first().waitFor({ state: "visible" });
  pass("Arabic admin dashboard rendered with RTL localization");

  const arabicSections = [
    ["", "admin-overview", "admin-overview-users", ["نظرة عامة", "التحليلات", "المستخدمون", "الملاحظات", "المحتوى التعليمي", "الإشراف", "الإعلانات"]],
    ["users", "admin-users", "admin-user-row", ["المستخدمون"]],
    ["feedback", "admin-feedback", "admin-feedback-detail", ["حفظ", "إضافة ملاحظة داخلية"]],
    ["content", "admin-content", "admin-content-title", ["حفظ مسودة", "نشر", "معاينة"]],
    ["moderation", "admin-moderation", "admin-moderation-detail", ["تمت المراجعة", "مرفوض", "تم اتخاذ إجراء"]],
    ["announcements", "admin-announcements", "admin-announcement-title", ["حفظ مسودة", "نشر"]],
    ["analytics", "admin-analytics", "admin-analytics-definitions", ["التحليلات"]],
  ];
  for (const [route, testId, readyTestId, expected] of arabicSections) {
    await page.goto(`${BASE_URL}/admin${route ? `/${route}` : ""}`, { waitUntil: "domcontentloaded" });
    await page.getByTestId(testId).waitFor({ state: "visible", timeout: 15_000 });
    await page.getByTestId(readyTestId).first().waitFor({ state: "visible", timeout: 15_000 });
    await assertAdminControls(`Arabic ${route || "overview"}`, expected);
  }
  pass("Arabic admin controls used translated action labels, never غير قابل للقياس");
  await page.evaluate(() => localStorage.setItem("app-lang", "en"));

  await auth("signOut");
  await waitForAuthUid(null);
  const normalUid = await auth("signIn", USER_B.email, USER_B.password);
  await waitForAuthUid(normalUid);
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("admin-forbidden").waitFor({ state: "visible", timeout: 15_000 });
  assert.equal(await page.getByTestId("admin-layout").count(), 0);
  assert.equal((await probe("readUser", [normalUid])).role, "user");
  pass("normal user remained blocked from the admin dashboard");

  console.log(`BROWSER_PASS ${passCount}`);
} finally {
  await browser?.close();
  await server.close();
}
