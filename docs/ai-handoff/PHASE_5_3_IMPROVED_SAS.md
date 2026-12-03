# Phase 5.3: Improved Spiritual Achievement Score (SAS) - Implementation Report

## 1. Scope and outcome

Phase 5.3 replaces false client-side "points awarded" behavior with a transparent, owner-scoped, **derived** SAS used for activity tracking only. No Firestore rule was weakened, no Cloud Function or server was added, no billing was enabled, and nothing was deployed or pushed.

The app derives a preliminary activity score from existing, auditable completion records. It does **not** claim that `users.totalPoints` or `users.streak` were securely updated. Those fields remain protected, the previous client writes to them were removed, and all completion feedback now says that trusted awarding is unavailable rather than saying points were earned.

Phase 5.4 (Community Improvements) and Phase 5.5 (Notifications) were not started.

## 2. Mandatory preparation and audit

Read before implementation:

- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md`
- `docs/ai-handoff/PHASE_5_1_DAILY_CHALLENGES.md`
- `docs/ai-handoff/PHASE_5_2_PERSONAL_JOURNAL.md`
- `docs/ai-handoff/PHASE_1_2_2_FINAL_VERIFICATION.md`
- `docs/ai-handoff/PHASE_1_2_1_SECURITY_CORRECTIONS.md`
- `docs/ai-handoff/PHASE_1_1_AUDIT_REPORT.md`

Inspected source areas:

- `firestore.rules` in full, with emphasis on `users`, `streaks`, `quranGoals`, `azkarProgress`, `dailyChallengeCompletions`, `leaderboard`, `analytics`, and `referrals`.
- `src/contexts/AuthContext.tsx`, `src/lib/firebase.ts`, `src/lib/leaderboardService.ts`.
- Every historical award path: `src/lib/azkarService.ts`, `src/pages/AzkarPage.tsx`, `src/pages/QuranChallengePage.tsx`.
- Source stores: `quranGoals/{userId_period}`, `azkarProgress/{userId}`, `dailyChallengeCompletions/{userId_dateKey_challengeId}`.
- Display surfaces: `src/pages/Index.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/LeaderboardPage.tsx`.
- `src/contexts/LanguageContext.tsx` EN/AR dictionaries and RTL wrapper.
- Existing design tokens in `tailwind.config.ts` and `src/index.css`.

### Backend availability finding

The repository contains no `functions/`, `server/`, `backend/`, `api/`, `firebase.json`, Cloud Functions dependency, or authenticated award endpoint. The old client-side award paths were already non-functional for normal users because `firestore.rules` requires `totalPoints` and `streak` to remain unchanged on user profile updates. Phase 5.3 removed those blocked writes instead of bypassing them.

## 3. Scoring rules

All values are centralized in `src/lib/sasScoring.ts`.

| Eligible activity | Points | Eligibility |
| --- | ---: | --- |
| Daily Qur'an goal | 25 | `completed === true`, valid period `daily`, `target > 0`, `progress >= target` |
| Weekly Qur'an goal | 35 | Same check for period `weekly` |
| Monthly Qur'an goal | 50 | Same check for period `monthly` |
| Morning Azkar | 20 | Known category with a valid stored date key |
| Evening Azkar | 20 | Known category with a valid stored date key |
| Sleep Azkar | 15 | Known category with a valid stored date key |
| After-Salah Azkar | 15 | `salah_YYYY-MM-DD` count is at least 5 |
| Daily challenge | 5 | Known catalog challenge, valid date key, owner match, one per user/day/challenge |

No points are granted for page visits, journal entries, general-dua session steps, referrals, community posts, quiz/lesson browsing, or unverified activity. The scoring explanation is localized in EN/AR and states that points track activity records, not sincerity or spiritual worth.

## 4. Deduplication and owner scoping

- Qur'an goals: one derived activity per period, keyed as `quran-goal:{period}`. Duplicate period records cannot increase the total.
- Azkar: one activity per known category per stored date, keyed as `azkar:{category}:{date}`. Salah requires five recorded completions on that date. The ambiguous legacy `salah` key is ignored to avoid double counting.
- Daily challenges: key derived from `getCompletionId(userId, dateKey, challengeId)`; duplicate rows for the same logical completion collapse to one activity.
- `loadSasSourceRecords(userId)` reads only the supplied (authenticated) user's own source records and rejects an empty user ID.
- `deriveSasActivities(records, expectedUserId)` rejects foreign `userId` values, malformed dates, unknown challenge IDs, and malformed records.
- `normalizeActivities()` de-duplicates by stable activity ID before totals, breakdowns, streaks, and recent activity are calculated.

## 5. Date and streak strategy

- Day keys are device-local `YYYY-MM-DD` values via the existing `getLocalDateKey()` helper. Absolute instants remain UTC ISO strings or Firestore timestamps.
- `isValidSasDateKey()` rejects impossible calendar dates such as `2026-02-30`.
- Consecutive-day arithmetic uses UTC calendar components built from the day key, avoiding daylight-saving shifts.
- Multiple activities on the same day count as one active day.
- Current streak includes today when today has activity; before today's activity it preserves a grace streak ending yesterday. A missed day breaks the streak.
- Longest streak is derived from the complete unique activity-date history.
- Activities with missing or invalid dates still contribute to the displayed points total, but not to active days or streaks.
- Azkar persistence now uses the same local-day convention as daily challenges and Qur'an/challenge records.

## 6. Trusted award boundary

`src/lib/sasAwardService.ts` exposes:

```ts
requestSasAward(request: SasAwardRequest): Promise<SasAwardResult>
```

It validates the request shape and returns:

- `{ status: "unavailable", messageKey: "sasAwardUnavailable" }` for a well-formed activity; or
- `{ status: "rejected", messageKey: "sasAwardInvalid" }` for an invalid request.

It performs **no** Firestore write. It is the single backend-ready boundary: a future authenticated, idempotent server endpoint can replace it without changing the UI concept. Until then, completion messages say the activity was saved and that trusted awarding is unavailable; they never say points were earned. Displayed point amounts were removed from Azkar and Qur'an-goal completion cards.

## 7. Secure trusted-backend strategy and exact blocker

### Proposed strategy (documented, not implemented)

1. Add a Firebase Cloud Function (2nd gen) callable endpoint, for example `awardSas`, with Firebase Auth verification and App Check.
2. The server re-reads the claimed source record with the Admin SDK and verifies the caller owns it. It never trusts client-supplied points, dates, or completion flags.
3. Use an idempotency ledger such as `sasAwardLedger/{userId_activityId}`. The award, ledger insert, and points/streak update happen in one Admin SDK transaction.
4. Use server-side `FieldValue.serverTimestamp()` for award time and recompute the authoritative streak from ledger dates on the server.
5. Apply server-side caps/rate limits and a server-owned allowlist of point values.
6. Keep all writes to `users.totalPoints` and `users.streak` behind the Admin SDK. Client rules remain unchanged for those fields.
7. Expose a server-derived verified score for the leaderboard, or write an admin-only denormalized leaderboard document via the Admin SDK. Do not use the derived client score for ranking.

### Exact blocker

There is no backend in this repository. Deploying Cloud Functions requires a Firebase **Blaze (pay-as-you-go) billing plan** and an approved billing account; enabling that or any other paid infrastructure requires your explicit approval, which has not been given. A self-hosted authenticated backend would likewise require infrastructure and credential approval.

A rules-only alternative is not acceptable: Firestore rules cannot atomically verify source records and update cross-document score/streak state without making the client authoritative, which is explicitly prohibited. Therefore authoritative awarding is **blocked**, `requestSasAward` remains inert, and no verified SAS leaderboard is claimed.

## 8. SAS write-path and Firestore security audit

Rules below are **source-only changes and were not deployed**. No runtime/emulator verification was performed.

| Path | Client writes | Rules status | SAS significance | Phase 5.3 action |
| --- | --- | --- | --- | --- |
| `users/{uid}` create | `AuthContext` creates the profile with `streak: 0`, `totalPoints: 0`, `role: "user"`, referral fields, and `lastActiveDate`. | `isValidUser`, `role == "user"`, zero score/streak required. Admin role cannot be self-granted. | No award at creation. | Unchanged; guarded by source test. |
| `users/{uid}` update | `ProfilePage` updates `name` only. Old `totalPoints: increment(...)` writes were removed. | Non-admin updates must preserve `role`, `referralCode`, `email`, `totalPoints`, and `streak`. `isOwner(uid)` is still required, so an admin cannot change another user's score through client rules. | Protected score/streak fields cannot be written by the client. | Removed blocked writes; added source-level guard test. |
| `users/{uid}` delete | None in app. | Admin only. | No SAS impact. | Unchanged. |
| `streaks/{uid}` | No application code reads or writes this collection. | Previously `allow write: if isOwner(userId)`, leaving a client-authoritative streak surface. | Latent client-authoritative streak path. | **Hardened source rule to owner-only read and `allow write: if false`.** Authoritative streaks deferred to the trusted backend. |
| `quranGoals/{userId_period}` | Client creates goals and updates `progress`, `completed`, `updatedAt`, `unit`, `target`. | Owner-scoped; create requires `userId == auth.uid` and `progress == 0`; update blocks ownership/period/createdAt changes. | Derived points require `completed === true` and `progress >= target`. Because the client can set those allowed fields, the derived score is not tamper-proof. | No score write. Limitation documented. |
| `azkarProgress/{userId}` | Client writes only its own completion map via `setDoc(..., { merge: true })`. | Write remains owner-only. Read was hardened from any authenticated user to owner-only. | Derived points come from stored category/date keys. A user can fabricate their own eligible dates, so derived SAS is not authoritative. | Owner-only read hardening; no score write. |
| `dailyChallengeCompletions/{completionId}` | Client creates one deterministic record per user/day/challenge; no-op resubmission, no delete. | Owner-only read/create; update must change no fields; delete denied. Phase 5.3 now enforces `completionId == userId_dateKey_challengeId`. | Derived dedupe uses the same computed key, so duplicate rows cannot inflate the total. Client can still create its own eligible completions. | Deterministic-ID rule added; no score write. |
| `leaderboard/{entry}` | No app write. | Admin-only write; authenticated read. `leaderboardService` actually reads `users` ordered by `totalPoints`. | Ranking is based on stored points, not verified SAS. Other users' activity records are private. | Added an explicit unverified-ranking notice; no ranking rewrite. |
| `analytics/{document=**}` | No app write. | Admin only. | No SAS data written. | Unchanged. |
| `referrals/{referralId}` | Client creates a self-referred record with an existing referrer. | Owner/admin read; create requires `referredUserId == auth.uid`; update/delete admin only. | Referral copy is informational only; no award flow exists. | Unchanged; limitation documented. |
| `posts`, `journalEntries`, Phase 4 collections | Existing domain writes only. | Existing owner/admin rules. | No SAS points or score fields are written. | Unchanged. |

Security conclusions:

- No rule was weakened. Two rules were hardened (`streaks` writes, `azkarProgress` reads) and one deterministic-ID constraint was added.
- No client-authoritative award or streak write remains in application code.
- The derived SAS remains a transparency view of client-writable source records, not a secure score.
- `src/lib/sasSecurity.test.ts` is a source-level guard for protected fields, removed writes, hardened rules, deterministic IDs, and absence of misleading reward copy. It does not prove deployed Firestore behavior.

## 9. User experience and localization

- `SasSummaryCard.tsx` provides guest, loading, error/retry, empty, compact, full breakdown, and recent-activity states.
- Home shows a compact derived card; Profile shows the full transparent breakdown.
- The leaderboard states that stored scores are not a verified SAS ranking.
- Azkar and Qur'an-goal completion feedback explicitly says trusted awarding is unavailable. No completion card displays a point amount.
- EN/AR keys were added to `LanguageContext.tsx`; the card uses logical alignment and an RTL-aware refresh icon, with `ar-EG` date formatting.
- Existing emerald/gold/ivory card surfaces were reused. No pressure, ranking, or "points earned" language remains for unavailable awards.

## 10. Files created

- `src/lib/sasTypes.ts` - shared activity, summary, source-record, and award request/result types.
- `src/lib/sasScoring.ts` - constants, date validation, derivation, de-duplication, sorting, streaks, points-by-type, and recent activity helpers.
- `src/lib/sasAwardService.ts` - inert trusted-award boundary.
- `src/lib/sasService.ts` - owner-scoped source loading and derived-summary assembly.
- `src/hooks/useDerivedSas.ts` - guest/auth/loading/error/reload hook.
- `src/components/SasSummaryCard.tsx` - shared derived SAS presentation.
- `src/lib/sasScoring.test.ts` - 10 scoring, validation, de-duplication, and streak tests.
- `src/lib/sasAwardService.test.ts` - 2 award-boundary tests.
- `src/lib/sasSecurity.test.ts` - 5 source-level security/copy guard tests.
- `src/lib/sasService.test.ts` - 3 owner-scoped loading/derivation tests.
- `src/components/SasSummaryCard.test.tsx` - 4 UI state tests.
- `src/hooks/useDerivedSas.test.tsx` - 3 hook state/retry tests.
- `docs/ai-handoff/PHASE_5_3_IMPROVED_SAS.md` - this report.

## 11. Files modified

- `src/lib/azkarService.ts` - added `getAzkarProgress()`, local-day keys, completion-only persistence, inert award call.
- `src/pages/AzkarPage.tsx` - removed protected-field writes and all point-amount reward copy; general dua is session-only.
- `src/pages/QuranChallengePage.tsx` - removed dynamic Firestore award write and point-amount completion copy; uses shared point constants for the award request only.
- `src/pages/Index.tsx` - displays derived SAS via the shared card.
- `src/pages/ProfilePage.tsx` - displays derived SAS and no longer shows hardcoded placeholder stats.
- `src/pages/LeaderboardPage.tsx` - added the unverified-ranking notice.
- `src/contexts/LanguageContext.tsx` - EN/AR Phase 5.3 keys and copy.
- `firestore.rules` - hardened `streaks` and `azkarProgress` rules and enforced deterministic daily-challenge IDs; source only, not deployed.
- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md` - status, architecture, and constraint updates.

## 12. Testing and verification results at Phase 5.3 completion (historical baseline)

### Tests

`npm test` (Vitest `run`): **15 files passed, 84 tests passed**, duration `5.03s`, no failures. Expected stderr includes React Router future-flag warnings and deliberate error-path logs from existing tests.

Phase 5.3 coverage includes:

- Documented point constants.
- Completed, incomplete, invalid, foreign, and duplicate Qur'an goals.
- Azkar category dates, invalid dates, ignored legacy keys, and salah threshold.
- Daily-challenge catalog validation, owner checks, deterministic deduplication, and invalid date rejection.
- ISO and Firestore Timestamp-like date normalization.
- Consecutive-day, missed-day, grace-day, duplicate-day, and longest-streak calculations.
- Undated source records contributing to totals but not streaks.
- Owner-scoped source loading and rejection of an empty user ID.
- Inert award boundary availability and invalid request rejection.
- Protected profile fields, removed client writes, hardened streak/Azkar rules, deterministic completion IDs, and absence of misleading reward copy.
- Guest, loading, retry, empty, populated, breakdown, and recent-activity UI states.
- Hook guest, authenticated load, and retry behavior.

### Lint (historical baseline)

`npm run lint`: **exit code 1**, **32 problems (20 errors, 12 warnings)**, 2 errors potentially fixable with `--fix`.

This is the pre-existing baseline. No SAS-specific file produces an error or warning. `LanguageContext.tsx` retains its pre-existing fast-refresh warning (also present before Phase 5.3).

### TypeScript (historical baseline)

`npx tsc --noEmit -p tsconfig.app.json`: **exit code 2**, **10 errors**. All ten are pre-existing and none is in a Phase 5.3 file:

- `src/lib/islamicLearningData.ts` lines 498, 620, 857: `"reference"` not assignable to `SourceType` (3).
- `src/lib/journalService.test.ts` line 55: mock `getDoc` is not promise-typed (1).
- `src/lib/learningProgressCalculations.test.ts` line 198: `completedAt` missing from `CatalogLesson` (1).
- `src/lib/prayerNotificationService.ts` line 89: `vibrate` not in `NotificationOptions` (1).
- `src/pages/FivePillarsPage.tsx` line 186: `quiz` missing from `Translations` (1).
- `src/pages/JournalPage.tsx` line 265: `personalGrowth` missing from `Translations` (1).
- `src/pages/LeaderboardPage.tsx` line 165: `noDataYet` missing from `Translations` (1).
- `src/pages/QuranReaderPage.tsx` line 189: `audio` used before declaration (1).

Earlier documentation claimed a clean typecheck; that claim was incorrect and is corrected here. Vite build does not typecheck, so a passing build does not invalidate these errors.

### Build (historical baseline)

`npm run build` was not run into `dist/` to avoid modifying build artifacts in the repository. The equivalent production command `npx vite build --outDir /tmp/opencode/phase53-verify-build --emptyOutDir` **passed**: `2236 modules transformed`, `✓ built in 13.60s`. Only the pre-existing browserslist/caniuse-lite age warning remains.

### Runtime testing not performed

- No authenticated browser session against real Firebase.
- No deployed-rules test, emulator, or `@firebase/rules-unit-testing` run.
- No Cloud Function/backend invocation, because none exists.
- No physical device, tablet, or responsive device QA.
- No offline/PWA persistence verification for the derived card.
- No independent security review or scholarly review of wording.

## 13. Limitations and remaining blockers

- The derived SAS is not authoritative and is not tamper-proof: its source records are written by the client under owner-scoped rules. It is a transparency view, not a secure score.
- Stored `users.totalPoints` and `users.streak` remain unchanged and may differ from the derived number. The leaderboard remains a stored-score ranking with a notice.
- **Authoritative awarding is blocked** by the absence of a trusted backend and the lack of approval for Blaze/billing or other paid infrastructure. See section 7.
- No verified cross-device streak or verified leaderboard exists.
- The first 300 daily-challenge completions are loaded into memory; large histories would need pagination or indexed aggregation.
- Client clocks remain a limitation for local day keys and client-generated timestamps.
- Qur'an goal points use `updatedAt` for the activity date; if absent or malformed, points are still shown but the record does not contribute to streaks.
- Only one Qur'an goal document per period is retained, so older completed goals are not separate history.
- Non-salah Azkar progress stores only the latest completion date per category; older category completions are not retained as separate history.
- `deleteQuranGoal()` reset shape remains potentially rule-fragile and was out of Phase 5.3 scope.
- Referral reward text remains informational; no client referral-processing/award flow exists.
- Firestore rules were modified in source but not deployed. No push, release, or Phase 5.4/5.5 work was performed.

## 14. Post-Phase 5.3 code-quality cleanup (current verification)

The historical 32 ESLint problems and 10 TypeScript errors in section 12 were fixed without changing the Phase 5.3 SAS behavior, roadmap, feature scope, or Firestore security rules. No global rule was disabled, no suppression comments were added, no `any` was introduced, and no `@ts-ignore` or assertion-only silence was used.

### Fixes applied

- **Type-model corrections**: added `"reference"` to `SourceType`; typed journal mock `getDoc`/transaction `get`; replaced the invalid `CatalogLesson.completedAt` test assertion with the actual source-record field; typed prayer notification options and prayer records; added the missing `quiz`, `personalGrowth`, and `noDataYet` EN/AR translation keys; moved the Qur'an audio hook above its dependent scope calculation; typed Firestore community timestamps and the `getTimeAgo` input; typed prayer-time state and prayer/Qibla error handling; replaced the iOS orientation permission access with a runtime type guard.
- **ESLint error corrections**: replaced `any` catch/props sites with `unknown`/concrete types, fixed `prefer-const` in Hijri and Qibla utilities, removed the redundant empty quiz-reset block, replaced empty interfaces with type aliases, and converted the Tailwind plugin `require` to an ESM import.
- **ESLint warning corrections**: added stable hook dependencies in `QuranMemorization.tsx` and `QuranReaderPage.tsx`; moved non-component exports out of component files (`authContext.ts`, `langContext.ts`, `buttonVariants.ts`, `toggleVariants.ts`) and removed unused variant/hook exports, clearing all fast-refresh warnings without disabling the rule.
- **Files created**: `src/contexts/authContext.ts`, `src/contexts/langContext.ts`, `src/components/ui/buttonVariants.ts`, `src/components/ui/toggleVariants.ts`.
- **Files updated for the cleanup**: `src/lib/islamicLearningTypes.ts`, `src/lib/journalService.test.ts`, `src/lib/learningProgressCalculations.test.ts`, `src/lib/prayerNotificationService.ts`, `src/contexts/LanguageContext.tsx`, `src/contexts/AuthContext.tsx`, `src/pages/QuranReaderPage.tsx`, `src/pages/FivePillarsPage.tsx`, `src/pages/CommunityPage.tsx`, `src/components/PrayerTimesDisplay.tsx`, `src/components/QuranMemorization.tsx`, `src/hooks/usePrayerTimes.ts`, `src/hooks/useQibla.ts`, `src/lib/communityService.ts`, `src/lib/hijriUtils.ts`, `src/lib/offlineQuranService.ts`, `src/lib/qiblaUtils.ts`, `src/components/ui/{badge,button,command,form,navigation-menu,pagination,sidebar,sonner,textarea,toggle,toggle-group}.tsx`, `tailwind.config.ts`, and both handoff documents. Context hook imports/mocks were updated to the new lowercase hook modules; `App.tsx` continues to use the existing providers. The `JournalPage.tsx` and `LeaderboardPage.tsx` TypeScript errors were resolved centrally by adding the missing translation keys, so those page files were not changed.

### Current verification results

- `npm run lint`: **exit code 0**; no ESLint problems.
- `npx tsc --noEmit -p tsconfig.app.json`: **exit code 0**; no TypeScript diagnostics.
- `npm test` (Vitest `run`): **exit code 0**; **15 files passed, 84 tests passed**, duration `5.68s`, no failures. Expected stderr remains limited to React Router future-flag warnings and deliberate error-path logs from existing tests.
- `npx vite build --outDir /tmp/opencode/goldenakhira-build-final --emptyOutDir`: **exit code 0**; `2239 modules transformed`, `✓ built in 13.05s`. Build output stayed under `/tmp`; repository `dist/` was not touched. Only the pre-existing browserslist/caniuse-lite age warning remains.

Phase 5.3 features and boundaries were preserved: derived SAS remains display-only, authoritative awarding remains blocked by the absent trusted backend and unapproved billing, Firestore rules were not weakened, and no Phase 5.4 work, deployment, or push was performed.
