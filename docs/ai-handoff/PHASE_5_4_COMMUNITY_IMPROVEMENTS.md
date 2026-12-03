# Phase 5.4: Community Improvements - Implementation Report

## 1. Scope

Phase 5.4 improves the existing `/community` screen without replacing it or changing the SAS architecture. The feed is now newest-first, capped, observable (loading/empty/error/refresh), and enriched with localized author/timestamp labels. Authenticated users can create, edit, and delete their own posts; any authenticated user like/unlike a post once and report a post with moderation-ready data.

Phase 5.5 (Notifications), admin UI work, deploy, and GitHub push were **not** started. Firestore rules were never deployed to production Firebase. Two verification passes validated them against local Firebase emulators and exercised authenticated community workflows in headless Chromium; the second pass found and fixed three genuine issues (see sections 9 and 11).

## 2. Mandatory Preparation and Reuse Review

Before coding, the following were inspected:

- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md`
- `docs/ai-handoff/PHASE_5_3_IMPROVED_SAS.md`
- `docs/ai-handoff/PHASE_5_2_PERSONAL_JOURNAL.md`
- `docs/ai-handoff/PHASE_5_1_DAILY_CHALLENGES.md`
- `src/pages/CommunityPage.tsx` and `src/lib/communityService.ts`
- `firestore.rules`, especially `posts`, the unused comments subcollection, and the deny-all fallback
- `src/contexts/AuthContext.tsx`, `src/contexts/authContext.ts`, and `src/lib/firebase.ts`
- `src/contexts/LanguageContext.tsx` and `src/contexts/langContext.ts`
- `src/lib/journalErrors.ts`, `src/lib/journalService.test.ts`, and `src/lib/sasSecurity.test.ts` as layering/test patterns
- `src/index.css` and `tailwind.config.ts` for emerald/gold/ivory design tokens

### Existing functionality decision

The original post + embedded comment model was preserved for compatibility. It was not migrated to a new post schema or a comments subcollection. Existing create/update/delete/comment functions remain exported with their original names, and `Post`/`Comment` compatibility aliases were added. New like and report collections were introduced because no such data existed before; the unused `/posts/{postId}/comments/{commentId}` rules were left untouched.

## 3. User Experience

- Newest-first feed with author name, relative timestamp, post text, and like/comment counts.
- Firestore query is ordered by `timestamp desc`; a defensive in-memory sort keeps malformed/undated records at the end.
- Feed is capped at the latest 20 posts (`COMMUNITY_FEED_LIMIT`). This is a limit, not cursor pagination.
- Skeleton loading state, empty state, error state with retry, and a manual refresh button with spinning feedback.
- Composer and edit controls are disabled while busy to prevent duplicate submissions; submit buttons require non-empty trimmed input.
- Owners see Edit/Delete on their own posts; admins also see Delete on foreign posts. Other signed-in users see Report.
- Edit reuses the existing inline editor with Save/Cancel. Delete and report require explicit confirmation dialogs with Cancel.
- Like/Unlike is a single toggle using deterministic identity documents. Comment add/delete remains available with bounded input and owner checks in the UI.
- Report form supports `spam`, `abuse`, `inappropriate`, and `other`, with optional bounded details.
- All new visible strings are defined in both English and Arabic dictionaries; the page uses `dir={dir}` for RTL.
- Existing mobile-first card layout, tokens, and `premium-shadow` styling were retained.

## 4. Files Created

- `src/lib/communityTypes.ts` - shared limits, report reasons, and post/comment/like/report types.
- `src/lib/communityErrors.ts` - typed validation, ownership, and conflict errors plus guards.
- `src/lib/communityValidation.ts` - input normalization, ownership helpers, derived like helpers, chronological sorting, relative-time formatting, and foreign-record parsing.
- `src/lib/communityService.test.ts` - 11 mocked Firestore service tests.
- `src/lib/communityValidation.test.ts` - 9 pure validation/ownership/date/parsing tests.
- `src/lib/communitySecurity.test.ts` - 5 static rule source guards.
- `src/pages/CommunityPage.test.tsx` - 7 UI tests.
- `firebase.json`, `.firebaserc`, `vitest.emulator.config.ts` - demo-project emulator hosts/ports and isolated Vitest config.
- `emulator/firestoreRules.test.ts` - 22 real Firestore-emulator rules tests.
- `emulator/browserCommunity.mjs` - headless-Chromium authenticated workflow runner with 22 checks.
- `src/lib/emulatorAuth.ts`, `src/lib/emulatorProbe.ts` - test-only helpers; neither is imported by the app bundle.
- `docs/ai-handoff/PHASE_5_4_COMMUNITY_IMPROVEMENTS.md` - this report.

## 5. Files Modified

- `src/lib/communityService.ts` - preserved the six original functions and added validation, bounded/observable reads, ownership checks, owner-scoped like/unlike, and append-only reports.
- `src/pages/CommunityPage.tsx` - state, refresh/error handling, localized labels/timestamps, owner/admin controls, confirmations, likes, comments, and reports.
- `src/contexts/LanguageContext.tsx` - EN/AR keys for all new community strings.
- `firestore.rules` - strict post schema/edit validation, comment validation, like rules, report rules, and helper validators; hardened further after two emulator passes (see section 11).
- `src/lib/firebase.ts` - explicit `VITE_USE_FIREBASE_EMULATORS=true` opt-in to the demo project; production config path is unchanged and emulator constants are absent from the production bundle.
- `src/pages/CommunityPage.tsx` - added stable `data-testid` hooks for browser automation; no behavior change.
- `emulator/browserCommunity.mjs` - added explicit English LTR check and an authenticated two-user comment append workflow.
- `emulator/firestoreRules.test.ts` - added three probes for multi-comment append, comment-subcollection impersonation, and report-read privacy with separator-containing UIDs.
- `package.json` - added `test:emulator` and `test:emulator:browser` scripts plus dev dependencies `@firebase/rules-unit-testing@5.0.2`, `firebase-tools@15.37.0`, and `playwright-core@1.65.1`.
- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md` - feature, collection, roadmap, and verification updates.

No SAS, Azkar, Quran, daily-challenge, journal, routing, billing, or deployment files were changed.

## 6. Data Model

```text
posts/{postId}
  author       string   validated display-name snapshot, max 80 chars
  authorId     string   request.auth.uid at create; immutable
  content      string   non-empty, max 500 chars
  timestamp    serverTimestamp()
  comments     array    existing embedded model, max 300 entries in rules

posts/{postId}/likes/{userId}
  postId       string   parent post id
  userId       string   request.auth.uid and document id
  createdAt    serverTimestamp()

postReports/{postId}_{reporterId}
  id           string   deterministic report id
  postId       string   existing parent post id
  reporterId   string   request.auth.uid
  reason       string   spam | abuse | inappropriate | other
  details      string   optional, max 300 chars
  status       string   always 'open' from clients
  createdAt    serverTimestamp()
  reviewedBy / reviewedAt / resolution   admin-controlled, not client-created
```

Design decisions:

- Like counts are derived from identity documents; no mutable `likeCount` is stored on a post.
- A second like writes nothing because the document id is the user's UID; a second report raises `CommunityConflictError` before writing.
- Report status is never trusted from the client. Rules allow admins alone to change moderation fields.
- The feed reads the validated `author` snapshot instead of fetching whole `users/{uid}` documents. This removes the old N+1 profile reads and avoids exposing private profile fields to the feed.
- Post and like timestamps use `serverTimestamp()`; report `createdAt` is constrained to `request.time` in rules. Embedded comment timestamps remain client ISO strings because they are stored inside post arrays; this is documented as a limitation.

## 7. Security and Firestore Rules

All rule changes remain in `firestore.rules` and were **not deployed** to production Firebase. They were compiled and exercised against the local Firestore emulator; emulator-driven fixes are listed in section 11.

- Post create now requires an exact field set, `authorId == request.auth.uid`, a non-empty bounded author/content, `timestamp == request.time`, and an empty `comments` array.
- Post edit by the owner changes only `content` and revalidates its length; authorship, author name, timestamp, and comments cannot be changed by that path.
- Comment append accepts exactly one well-formed new comment whose `authorId` equals the authenticated user, proves all prior comments are preserved with `removeAll`, and caps the array at 300. Comment deletion requires the comment author or the post owner. The unused comments subcollection now also keeps `authorId` immutable and revalidates content on update.
- Post delete remains owner/admin-only.
- Likes require `likeId == request.auth.uid`, `postId` matching the parent, `userId == request.auth.uid`, and `createdAt == request.time`. Updates are denied, so a repeated like cannot mutate an existing identity. Deletion is owner-only.
- Reports require a deterministic id, authenticated reporter id, allowed reason, bounded details, `status == 'open'`, server time, and an existing parent post. Clients cannot create `reviewed`/`dismissed`/`actioned` records.
- Report reads require authentication. An existing report is readable only when `resource.data.reporterId == request.auth.uid` or the requester is an admin, while a missing deterministic report can be probed safely so the service can detect duplicates without exposing another user's report. Ownership is read from the document field, not parsed from the ID, so custom UIDs containing `_` cannot gain access. Report updates are admin-only and limited to moderation fields while preserving id/post/reporter. Deletion is admin-only.
- The catch-all `match /{document=**} { allow read, write: if false; }` remains intact.
- Client ownership/conflict checks are convenience guards; Firestore rules remain the authoritative boundary.

### Documented limits

- No trusted backend or Cloud Function was added. True moderation workflow, abuse escalation, authoritative like aggregation, and server-generated comment timestamps remain outside this phase.
- Firestore rule syntax and runtime permissions are now validated with 22 local-emulator tests using `@firebase/rules-unit-testing`; `communitySecurity.test.ts` remains an additional source guard, not proof of runtime security. Rules have not been deployed, and headless Chromium automation is not a human/device-level browser review.
- The unused `posts/{postId}/comments/{commentId}` subcollection has no database-level count limit and remains readable to any authenticated user. The app uses embedded array comments instead; the subcollection's create/update paths are now author-immutable and content-validated.
- The existing embedded-comment 1 MB document-size risk is unchanged; a 300-comment cap reduces but does not eliminate it.
- The feed is a latest-20 limit rather than cursor pagination; older posts are not reachable from this screen.

## 8. Tests

Code-level coverage totals 32 tests across 4 files; the verification passes added 22 emulator rule tests and 22 browser checks:

- Validation: trimmed/bounded posts and comments, report reasons/details, user IDs, report IDs, owner/admin permissions, duplicate like detection, chronological sorting, EN/AR relative-time templates, and malformed-record normalization.
- Service: validated create/read/update/delete, capped feed and propagated read failure, foreign post edit/delete rejection, atomic comment append/delete, deterministic like/unlike with no second write, and open-report create with duplicate/invalid rejection.
- Rules source: strict post schema, validated edit/comment paths, one-per-user likes, admin-controlled report moderation, and deny-all fallback.
- UI: capped feed plus loading/empty/guest states, retryable error, create success, owner-only controls, confirmation before delete, like/unlike toggling, confirmed report, and Arabic RTL.
- Emulator rules: unauthenticated denial, valid/invalid post creates, identity substitution, owner edits/deletes, immutable fields, single and repeated comment append/cap/delete/impersonation, subcollection author immutability, like identity/duplicate/parent existence, report creation/privacy/status (including separator-containing UIDs), admin moderation and role escalation, invalid/oversized/client-timestamp payloads, safe missing-report probes, and deny-all fallback.
- Browser automation: two separate emulator users plus allowed and rejected create/edit/delete/like/unlike/report workflows, multi-user comment append, derived like counts, report privacy, loading/empty/error/retry states, and explicit EN LTR / AR RTL rendering.

## 9. Verification Results

Final pass run from the repository root on 2026-11-30 with `PATH=/tmp/opencode/jre21/bin:$PATH` (local JRE). All commands exited 0:

- `npm run test:emulator` - **22/22 emulator rules tests passed** in ~5.2s against `demo-goldenakhira` Auth/Firestore emulators.
- `npm run test:emulator:browser` - **22/22 browser checks passed** (`BROWSER_PASS 22`) in headless Chromium 158.0.8127.88 via `playwright-core`.
- `npm run lint` - no ESLint problems.
- `npx tsc --noEmit -p tsconfig.app.json` - no diagnostics.
- `npm test` - **19 files passed, 116 tests passed** (baseline: 15 files, 84 tests). Expected stderr came from deliberate error-path tests and existing React Router warnings.
- `npx vite build --outDir /tmp/opencode/goldenakhira-build-phase-5-4-verification --emptyOutDir` - built in 8.62s. Output stayed under `/tmp`; repository `dist/` was not used. Grep of the output bundle found no demo-project host, emulator port, or test-only module strings.

Earlier passes on 2026-11-29 ran 19 emulator tests and 19 browser checks; the second pass added the three probes and two browser checks that exposed/verified the fixes below.

## 10. Review Checklist

- Confirm the latest-20 feed limit is preferable to adding cursor pagination in a later phase.
- Confirm that hiding Report on the owner's own post is acceptable; rules still allow any authenticated reporter.
- Confirm that embedded-array comments should remain until a later migration to a comments subcollection.
- Deploy rules only through the normal reviewed Firebase workflow if/when approved; this phase did not deploy them.

## 11. Emulator and Authenticated Runtime Verification

### Isolation

All verification used the demo project `demo-goldenakhira`, Auth emulator `127.0.0.1:9099`, and Firestore emulator `127.0.0.1:8080`. Client connection is opt-in through `VITE_USE_FIREBASE_EMULATORS=true`; without it, the original production Firebase config path is used and the production bundle contains no demo-project or emulator-host strings. No production Firebase project, account, data, deployment, billing, or infrastructure was touched.

This environment has no system Java, so a Temurin 21 JRE was installed under `/tmp/opencode/jre21` and the emulator commands were run with `PATH=/tmp/opencode/jre21/bin:$PATH`. The Firestore emulator JAR is cached at `/home/usama/.cache/firebase/emulators/cloud-firestore-emulator-v1.22.0.jar`. These are environment-only paths; no application code or repository config depends on them. Re-running requires a Java 17+ runtime on `PATH` (or an equivalent local JRE).

### Real Firestore rules tests

`emulator/firestoreRules.test.ts` uses `@firebase/rules-unit-testing` against the running emulator and covers posts, embedded comments, likes, reports, admin moderation, role escalation, invalid/oversized/client-timestamp data, report privacy/status, and the deny-all fallback. The first real-emulator run exposed issues that source-text tests could not catch, and these were fixed in `firestore.rules`:

- Firestore Rules does not support lambda/filter expressions; comment validation now uses supported array set/index operations.
- Comment append validation needed non-empty indexed access and a safe empty-array branch.
- Like creation now requires the parent post to exist.
- The service's deterministic duplicate-report pre-check initially hit a permission error on a missing document; report reads now allow a safe missing-document probe while existing reports remain reporter/admin-only.
- Moderation tests were corrected to use a non-owner reporter so admin-only behavior was tested honestly.

A second pass added three probes that failed against the then-current rules and now pass after targeted fixes:

- **Second comment was impossible**: the comment-update rule required every new array element to already exist in the old array, so appending to a post with existing comments was denied. The append branch now uses `removeAll` to prove prior comments are preserved verbatim and exactly one new valid self-authored comment is added.
- **Comment subcollection impersonation**: the unused `posts/{postId}/comments/{commentId}` update rule allowed an author to rewrite `authorId` to another user. `authorId` is now immutable there, create/update field sets are restricted, and content is revalidated on update.
- **Report privacy by ID suffix**: report reads parsed the reporter UID from the document ID suffix, so a custom UID such as `victim` could read a report whose reporter UID was `a_victim`. Reads now compare `resource.data.reporterId` to `request.auth.uid`; safe missing-document probing is preserved.

No client authorization was bypassed to make these tests pass. The deny-all fallback and all previously verified denials remain intact.

### Authenticated browser workflow

`emulator/browserCommunity.mjs` starts Vite with emulator opt-in and drives real headless Chromium with two independently created emulator users. It verified:

- User A created, refreshed, edited, and deleted a post; User B could not edit or delete it through the UI or direct writes.
- User B and User A liked/unliked the post; derived counts matched the like identity documents, and duplicate like writes were denied.
- User B submitted a report with `status: 'open'`; ordinary users could not change status or read another user's report.
- User B added a comment and User A appended a second one; both authors' comments persisted and rendered.
- Loading, empty, denied-read error, retry recovery, explicit English LTR, and Arabic RTL states rendered in the browser.

The error/retry check temporarily loaded rules that deny post reads into the local emulator, then restored the real `firestore.rules`; this exercises real rule enforcement rather than a mocked UI error.

### Verification boundaries

This was **automated browser verification in a real browser engine**, not manual/human UI testing or a real-device check. It also does not prove production behavior: the rules remain undeployed, and no production Firebase instance was used. Admin moderation and role-escalation denial were verified by emulator rules tests, not by an admin clicking through a UI (no admin UI exists in this phase). Comment-limit enforcement beyond the 300-array cap and subcollection read privacy were verified at rule level only because the app does not use that subcollection.
