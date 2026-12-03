# Phase 6: Admin Dashboard, Analytics, Feedback & Educational Content

## Status

**Complete — implementation and verification passed on 2026-11-30.** Stop here for user review. No Phase 7 work, deployment, GitHub push, billing, paid service, or production Firebase change was performed.

## 1. Scope delivered

### 1.1 Protected admin shell and navigation

- Added `/admin` with nested routes:
  - `/admin` — overview counts and links.
  - `/admin/analytics` — measured analytics and metric definitions.
  - `/admin/users` — read-only basic profile directory with event-derived last activity.
  - `/admin/feedback` — inbox, status, response, and admin-only internal notes.
  - `/admin/content` — educational content publishing.
  - `/admin/moderation` — report queue, linked post preview, decision recording, confirmed post deletion.
  - `/admin/announcements` — in-app announcement/reminder publishing and status changes.
- `AdminGate` renders loading, guest/non-admin forbidden, and authorized states. `AdminLayout` provides responsive desktop/mobile navigation.
- Bottom navigation is hidden on `/admin/*`; the Profile page shows an Admin link only when the trusted user document has `role === "admin"`.
- All new screens use EN/AR translations, `dir={dir}`, loading/error/empty states, and the existing Emerald/Gold/Ivory design tokens.

### 1.2 Authorization and provisioning boundary

- The only admin authority is the existing trusted `users/{uid}.role == "admin"` document read by `isAdmin()` in `firestore.rules`. The UI check is convenience only.
- No custom claims, email allowlist, backend, in-app promotion, role editor, password/token access, or account deletion was added.
- **Operational blocker preserved:** no secure production admin-provisioning path exists in this app. The first administrator must be provisioned out-of-band by a trusted operator (Firebase console/Admin SDK). The browser test simulates this only in the emulator with the Firestore emulator owner credential; that helper is test-only and is not part of the app bundle.

### 1.3 Firestore rules (source updated; not deployed)

Added Phase 6 collections while preserving the deny-all fallback and all earlier private-data boundaries:

- `feedback/{feedbackId}`: authenticated owner creates bounded `suggestion | bug | general | question | feature_request | content_correction` records with `status: "new"`, own `userId`, and server time. Owners read only their own records; admins read all and update only `status`, `adminResponse`, `updatedAt`. No client can delete feedback.
- `feedback/{feedbackId}/internalNotes/{noteId}`: admin-only reads and appends; updates/deletes denied. Owners cannot read notes through the parent document.
- `educationalContent/{contentId}`: public read only when `status == "published"`; admin-only create/update with validated type/category/title/body/reference and optional HTTPS-only cover URL. Author and creation time are immutable; no client delete.
- `announcements/{announcementId}`: public read only when published; admin-only validated writes; archived/draft notices stay admin-only.
- `analyticsEvents/{eventId}`: append-only minimal events. Public/guest create is allowed only with anonymous identity; authenticated create requires the caller's own UID and `authState: "authenticated"`. Only admins read; no update/delete. Allowed keys exclude email, name, IP, free text, journal content, notes, and other private data.
- Existing private collections (journals, Quran notes, progress, quiz attempts, Azkar, daily challenge records, tokens) were not opened to admins or analytics.

The rule source changes are **not deployed** to any production project.

### 1.4 Analytics

- `RouteAnalyticsTracker` runs inside `BrowserRouter`, waits for auth to resolve, and best-effort records a `page_view` plus a mapped `feature_view` for visited feature routes. Writes fail silently and never interrupt navigation.
- `EducationDetailPage` records an additional `content_view`; `FeedbackPage` records `feedback_submitted`.
- A localStorage session ID deduplicates visits without storing personal data.
- Pure helpers derive visitors, unique visitors, registered users, active users today/month, returning users, viewers, page/feature views, engagement events, top pages/features, and a 14-day UTC trend. Duplicate event IDs are ignored; malformed events without timestamps are skipped; an empty dataset returns zeroes rather than fabricated numbers.
- The UI explicitly states that traffic source/demographics are unmeasurable and that no paid analytics, personal profiles, private journals, notes, passwords, or tokens are used. Counts are based on the most recent 2,000 stored events.

### 1.5 Feedback, education, moderation, announcements

- `/feedback` supports all six feedback categories with validated subject/message, owner-scoped "My feedback", admin responses, statuses, and admin-only internal notes.
- Admin content publishing supports all eight content types and seven categories, draft/publish/edit/unpublish/archive, preview, optional HTTPS cover URL, and reference. Normal users see only published content on `/education` and `/education/:contentId`; direct draft navigation shows an unavailable state.
- Content copy is admin-authored and labelled as educational, not a fatwa. Quotations, authenticity, rulings, and scholar approval are never auto-asserted.
- Moderation shows reports with reasons/status and linked post previews, records decisions through the existing report fields, and requires confirmation before deleting a reported post.
- Announcements are published in-app on the home page and education page, are labelled as **not device push notifications**, and link to the existing local notification settings. No FCM/Web Push/background push was added.

## 2. New and updated files

Key additions include:

- `src/lib/adminTypes.ts`, `adminValidation.ts`, `adminAuthorization.ts`, `adminParsers.ts`, `feedbackService.ts`, `educationalContentService.ts`, `adminDataService.ts`, `analyticsService.ts`, `analyticsCalculations.ts`, `adminLabels.ts`.
- `src/components/AdminGate.tsx`, `AdminLayout.tsx`, `AdminUi.tsx`, `AnnouncementsPanel.tsx`, `RouteAnalyticsTracker.tsx`.
- `src/pages/admin/AdminOverviewPage.tsx`, `AdminAnalyticsPage.tsx`, `AdminUsersPage.tsx`, `AdminFeedbackPage.tsx`, `AdminContentPage.tsx`, `AdminModerationPage.tsx`, `AdminAnnouncementsPage.tsx`.
- `src/pages/FeedbackPage.tsx`, `EducationPage.tsx`, `EducationDetailPage.tsx`.
- Updated `src/App.tsx`, `src/components/BottomNav.tsx`, `src/components/QuickActions.tsx`, `src/pages/Index.tsx`, `src/pages/ProfilePage.tsx`, `src/contexts/LanguageContext.tsx`, and `firestore.rules`.
- Test-only updates: `src/lib/emulatorProbe.ts`, `emulator/firestoreRules.test.ts`, `emulator/browserCommunity.mjs`; new unit tests for admin validation, analytics calculations, AdminGate, AdminUi error labels, and public education rendering/RTL.
- Post-implementation label fix: `src/contexts/LanguageContext.tsx`, `src/components/AdminUi.tsx`, every `src/pages/admin/*` page, `src/pages/FeedbackPage.tsx`, `src/pages/EducationPage.tsx`, and English/Arabic browser control-label assertions.
- Data-loading failure fix: new `src/lib/adminErrors.ts` and `src/lib/adminErrors.test.ts`; `src/contexts/LanguageContext.tsx`; rewritten `src/pages/admin/AdminOverviewPage.tsx` and `src/pages/admin/AdminUsersPage.tsx`; error-aware load/action handling in `AdminAnalyticsPage.tsx`, `AdminFeedbackPage.tsx`, `AdminContentPage.tsx`, `AdminModerationPage.tsx`, `AdminAnnouncementsPage.tsx`, `FeedbackPage.tsx`, and `EducationPage.tsx`; legacy-rules regression checks in `emulator/browserCommunity.mjs`.

## 3. Verification results

All commands were run locally with `PATH=/tmp/opencode/jre21/bin:$PATH` where the emulator was involved. Only the `demo-goldenakhira` Auth/Firestore emulators were contacted; no production Firebase project was contacted.

| Check | Exact result |
| --- | --- |
| `npm run lint` | Exit 0, no problems. |
| `npx tsc --noEmit -p tsconfig.app.json` | Exit 0, no diagnostics. |
| `npm test` | Exit 0, 29 test files passed, 146 tests passed. |
| `PATH=/tmp/opencode/jre21/bin:$PATH npm run test:emulator` | Exit 0, 29/29 emulator rule tests passed. |
| `PATH=/tmp/opencode/jre21/bin:$PATH npm run test:emulator:browser` | Exit 0, `BROWSER_PASS 48`, headless Chromium, no page errors. |
| `npx vite build --outDir /tmp/opencode/goldenakhira-build-phase6-load-failure-fix --emptyOutDir` | Exit 0, built in 12.58s. Repository `dist/` untouched. |

Production build grep found no `demo-goldenakhira`, `emulatorProbe`, `emulatorAuth`, or `VITE_USE_FIREBASE_EMULATORS` strings in `/tmp/opencode/goldenakhira-build-phase6-load-failure-fix`.

### 3.1 Emulator rule coverage

The 29 rule tests include Phase 6 cases for:

- Feedback owner/admin read isolation, forged identity/status fields, admin-only response updates, no deletes, and admin-only internal notes with no note updates/deletes.
- Published-only content/announcement reads; admin-only create, publish, unpublish, archive, and edit; rejection of non-HTTPS covers, invalid statuses/categories, and empty bodies.
- Analytics anonymous/authenticated identity consistency, admin-only reads, rejection of PII/extra fields/forged identity/oversized paths, and append-only behavior.
- Deny-all fallback for unconfigured collections and user role-escalation prevention.

### 3.2 Browser coverage (`BROWSER_PASS 48`)

The browser suite still covers all earlier community and Phase 5.5 flows and adds Phase 6 checks for:

- Non-admin blocked from `/admin`; direct self-promotion denied by rules; out-of-band provisioned admin can access the dashboard.
- Feedback submission, owner privacy, admin review, and admin-only internal note visibility.
- Moderator decision recording on an open report.
- Draft/published content and announcement creation, public visibility, direct draft-article unavailable state, and guest rule denials.
- Admin analytics rendering with metric definitions.
- Arabic RTL admin dashboard rendering.
- English and Arabic control-label checks on Overview, Users, Feedback, Educational Content, Moderation, Announcements, and Analytics: no button/link uses `Not measurable` / `غير قابل للقياس`, and expected action labels (Save, Save draft, Publish, Preview, Reviewed, Add internal note, etc.) are present.
- The measurement limitation is asserted to remain inside the Analytics definitions card only.
- Legacy-rules simulation: with the Phase 6 collections denied, the exact `permission-denied` list failures are asserted; Overview keeps independently authorized counts and marks only denied sources `Unavailable`; Users keeps the directory and shows a supplementary activity warning; Analytics, Feedback, Content, and Announcements show actionable rule-deployment errors; Moderation stays fully usable.
- A normal, non-admin user is re-checked at the end of the run and remains blocked from `/admin` with `role == "user"`.

### 3.3 Follow-up fix: measurement text appearing on admin controls

**Root cause.** `t.adminNotMeasurable` (`Not measurable` / `غير قابل للقياس`) was introduced as an analytics-limitation label, but it was also reused as the generic fallback for every admin load failure, action failure, and missing-value state. The shared `AdminError` component renders whatever `message` it is given, and every admin page passed that same analytics string. When an admin Firestore read failed (for example, if the updated rules were not deployed), each section showed `Not measurable` in its error panel instead of an actionable error; because that panel is the only visible content alongside the Retry/action controls, the text appeared to label those buttons. No button JSX used the key directly — the defect was semantic reuse of one translation key across unrelated states.

**Fix.** The translation was split into purpose-specific keys:

- `adminLoadError` for failed data loads.
- `adminActionError` for failed save/status/moderation/feedback actions.
- `adminUnknown` for missing role and missing date values.
- `adminNotMeasurable` is retained only inside the Analytics definitions card, immediately followed by the explicit `adminTrafficNotMeasurable` explanation.

`AdminError` now defaults to `adminLoadError` and always renders `t.retry` as its button label. All admin pages plus `/feedback` and `/education` use the appropriate key. Firestore rules and analytics calculations were not changed.

### 3.4 Follow-up fix: actual Admin Dashboard data-loading failure

**Exact root cause.** The application is configured for production Firebase (`faithapp-e701c`) unless `VITE_USE_FIREBASE_EMULATORS=true` is set explicitly (test-only). The Phase 6 Firestore rule source adds `feedback`, `feedback/{id}/internalNotes`, `educationalContent`, `announcements`, and `analyticsEvents`, but those rules were never deployed. Under the still-live legacy rules those collection paths fall through to the final `allow read, write: if false;` deny-all clause. Browser-side probes under simulated legacy rules returned Firebase code **`permission-denied`** with message **`false for 'list' @ L29`** for every Phase 6 list query. Authentication and role were correct in the same browser session: `users/{uid}.role` read back as `"admin"`, and `listAdminUsers`, `listReports`, and `listPostsForModeration` all succeeded. The failure was therefore **undeployed rules**, not a missing index, missing collection, wrong field name, wrong document path, or failed role lookup. No `failed-precondition`, `unauthenticated`, or `unavailable` error was observed. No single service error cascaded into every section after this fix; the original all-sections failure came from each page independently issuing one of the denied queries.

**Sections affected under the undeployed rules:**

- Analytics — `listAnalyticsEvents()` denied (`analyticsEvents`).
- Feedback inbox — `listAllFeedback()` denied (`feedback`).
- Educational Content — `listAllContent()` denied (`educationalContent`).
- Announcements — `listAnnouncements()` denied (`announcements`); public `/education` was also denied for `listPublishedContent()` and published announcements.
- Overview — all six counts loaded through `Promise.all`; one denied Phase 6 query rejected the shared promise and hid every count.
- Users — the directory itself (`listAdminUsers`) worked, but supplementary last-activity (`listAnalyticsEvents`) was denied.
- Moderation — worked; it uses the pre-existing `postReports`/`posts` rules.
- Public `/feedback` "My feedback" — `listMyFeedback()` denied for owner reads because the `feedback` rules were not deployed.

**What was fixed in the app (without changing production rules):**

- Added `src/lib/adminErrors.ts`: `adminErrorMessage(t, error, fallback)` maps `permission-denied`, `unauthenticated`, `unavailable`, and `failed-precondition` to distinct EN/AR messages. Unknown errors keep a generic load/action fallback. Raw error text and document paths are never shown.
- Replaced the displayed generic `adminLoadError` with the actual Firestore error class on every admin page plus `/feedback` and `/education`; action failures retain the `adminActionError` fallback.
- Rewrote Overview to use `Promise.allSettled` per source: available counts stay visible, denied sources show `Unavailable`, and a single per-source error list plus a working Retry button appears. No section can hide another section's data.
- Rewrote Users so the directory and analytics-derived activity load independently; a denied activity query shows a small warning with Retry instead of hiding the user list.
- Added semantic translations `adminUnavailable`, `adminPermissionDenied`, `adminSignInRequired`, `adminUnavailableError`, `adminIndexError`, `adminOverviewPartialError`, and `adminActivityUnavailable` in EN/AR.
- Added unit tests for the error mapper and browser regression assertions that simulate legacy rules, assert the exact `permission-denied` codes/messages, verify independent-section behavior, and confirm no uncaught page errors.
- Firestore rules, analytics calculations, production config, and admin authorization were not changed. No broader permissions, fake data, hidden errors, or paid services were introduced.

## 4. Known limitations / handoff notes

- First-admin provisioning remains an out-of-band operational task. The app intentionally has no recovery/promotion UI.
- **Owner action still required:** the Phase 6 Firestore rules in `firestore.rules` must be deployed to `faithapp-e701c` by the project owner. Until then the production Admin Dashboard will continue to show the rule-deployment error for Analytics, Feedback, Educational Content, Announcements, and public education/feedback reads. This fix makes the failure accurate and non-cascading; it cannot make denied production reads succeed. No production rules or config were modified.
- Analytics are client-reported and bounded to the most recent 2,000 events. They can under-count when writes fail or storage is trimmed; no synthetic filler is used. Traffic source, demographics, and cross-device identity are explicitly not measured.
- Announcements are in-app only. Local/browser reminder settings remain Phase 5.5 behavior; there is no background push.
- Automated emulator/browser verification is not a human device review. Production notification delivery, real-device UI, and deployed rules were not tested.
- No Phase 7, deploy, push, billing, paid analytics, production config change, or weakening of rules was performed.
