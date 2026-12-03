# Phase 5.1: Daily Challenges - Implementation Report

## 1. Scope

Implemented a unified Daily Challenges experience by extending the existing Quran Challenge page instead of adding a second disconnected challenge system. The page now presents six practical daily challenges, category browsing, details, daily progress, per-user completion tracking, and challenge history. The pre-existing daily/weekly/monthly Qur'an reading goal is preserved below the new section and still uses `quranGoals/{userId}_period`.

Phase 5.2 (Personal Journal), 5.3 (SAS improvements), 5.4 (Community), and 5.5 (Notifications) were not started. Nothing was deployed or pushed.

## 2. Mandatory Preparation and Inspection

Before changing code, the following were read:

- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md`.
- `docs/ai-handoff/PHASE_4_4_LEARNING_PROGRESS.md` and the earlier Phase 3/4 handoffs relevant to challenges and progress.
- `docs/ai-handoff/PHASE_1_2_2_FINAL_VERIFICATION.md` for the existing SAS rule limitation.

The following source areas were inspected:

- `src/pages/QuranChallengePage.tsx` and `src/lib/quranGoalService.ts`: existing "Quran Challenge" goal tracker with progress, undo, target controls, and `quranGoals` persistence.
- `src/lib/azkarService.ts`: daily category completion tracking in `azkarProgress/{userId}` using UTC date keys.
- `src/hooks/useTasbih.ts`: existing Dhikr presets.
- `src/App.tsx`, `src/components/QuickActions.tsx`, and `src/components/BottomNav.tsx`: routes and navigation.
- `src/contexts/AuthContext.tsx`, `src/contexts/LanguageContext.tsx`, `src/lib/firebase.ts`, and `firestore.rules`.
- Phase 4 progress services/types (`fivePillarsProgress`, `islamicLearningProgress`, `islamicQuizAttempts`) and the Phase 4.4 dashboard.
- Existing Tailwind/design tokens (`emerald-gradient-bg`, `gold-gradient-bg`, ivory surfaces), `Progress`, `Button`, and Vitest/jsdom setup.

### What already worked

- Qur'an reading goal creation, progress updates, target controls, and optional completion reward logic in `QuranChallengePage.tsx`.
- Daily Azkar completion state in `azkarProgress/{userId}`.
- Phase 4 lesson/quiz source records and the derived Learning Progress dashboard.
- Authentication, language preference, RTL direction, and the emerald/gold/ivory design system.

### What was incomplete

- No general daily challenge list, categories, details, or cross-topic completion tracking existed.
- "Quran Challenge" meant a reading goal, not a discoverable set of daily practical habits.
- There was no per-day challenge completion history and no explicit local-day/timezone strategy.
- The existing client-side SAS award path was already identified as blocked by owner-only profile rules in Phase 1.2.2; no new rewards were added.

## 3. Implementation Architecture

The existing `/quran-challenge` page is now the unified Daily Challenges page. A reusable `DailyChallengesSection` is rendered above the preserved Qur'an goal tracker.

Routes:

- `/daily-challenges` - new primary route (public, with guest state).
- `/quran-challenge` - retained as an alias; no longer wrapped in `AuthGate` so guests can discover challenges and see a sign-in prompt.
- Home quick action now opens `/daily-challenges`.

Layers:

```
dailyChallengeCatalog.ts      -> six challenge definitions and reference labels
dailyChallengeCalculations.ts -> pure date/status/history/dedupe logic
dailyChallengeService.ts      -> Firestore reads and deterministic completion writes
DailyChallengesSection.tsx    -> list, filters, details, progress, history, states
QuranChallengePage.tsx        -> hosts the section and preserves the existing goal tracker
```

No aggregate summary document was added. Daily progress and history are derived at read time from completion records.

## 4. Challenge Content and Accuracy

| Category | Challenge | Evidence type | Reference label |
|---|---|---|---|
| Qur'an | Read a short passage from the Qur'an | Qur'an | Qur'an 73:20 |
| Salah | Pray the next prayer on time | Qur'an | Qur'an 4:103 |
| Dhikr | Remember Allah with a short dhikr | Hadith | Sahih Muslim 2694 |
| Dua | Make a sincere personal dua | Qur'an | Qur'an 2:186 |
| Islamic learning | Review one Islamic lesson | Suggested activity | None |
| Good character | Speak gently today | Hadith | Sahih al-Bukhari 6475; Sahih Muslim 47 |

Accuracy safeguards:

- Only reference labels are stored; no Qur'an/Hadith text, Arabic wording, or translation is fabricated.
- Details label each item as a Qur'an reference, Hadith reference, or suggested activity.
- A visible note says references are for orientation only and wording should be verified with authentic sources.
- A neutral note says challenges are suggested activities, not new religious obligations or rulings.
- No SAS points, streaks, leaderboards, pressure messaging, or competitive ranking were added.
- Religious content remains AI-assisted draft wording and still requires qualified scholarly review.

## 5. User Experience

- Header explains the purpose of the page; the existing Qur'an goal remains clearly separated as "Qur'an reading goal".
- Daily progress card shows `completed / total`, a progress bar, and the date-derived focus challenge.
- Category filter chips: All, Qur'an, Salah, Dhikr, Dua, Islamic learning, Good character.
- Each card shows title, short description, category, status (`Completed today`, `Active`, or `Available`), and a focus badge when applicable.
- Tapping a card opens detail content with evidence type/reference and a simple "Mark complete" action.
- Completed challenges remain openable; reopening does not alter the stored completion.
- Related app areas are linked without auto-completing anything: Qur'an reader, Prayer Times, Digital Tasbih, Dua Library, and Structured Learning.
- Guest users can browse challenges but are asked to sign in before completion; no Firestore reads are triggered.
- Loading, error/retry, empty history, completion feedback, and Arabic RTL states are implemented.
- Mobile-first layout uses the existing card/button/progress components and emerald/gold/ivory palette.

## 6. Data Model and Timezone Strategy

New collection:

```
dailyChallengeCompletions/{completionId}
  userId                 string   (owner UID)
  challengeId            string   (one of the six catalog IDs)
  dateKey                string   (device-local YYYY-MM-DD)
  completedAt            string   (absolute UTC ISO instant)
  timezoneOffsetMinutes  number   (JS getTimezoneOffset at completion)
```

Document ID: `${userId}_${dateKey}_${challengeId}`.

Timezone strategy:

- A "day" is the user's device-local calendar day via `getLocalDateKey(date)`.
- Absolute completion instants are always stored as UTC ISO strings.
- The UTC offset at completion is stored for clarity; no server-side timezone conversion is attempted.
- At local midnight, the component updates `dateKey` and reloads completions, so yesterday's completions no longer count toward today's progress.
- Code-level tests cover local date transitions (`23:59` to `00:01`) and padded month/day values.

Duplicate prevention:

- Deterministic document IDs prevent more than one record per user/day/challenge.
- The service checks for an existing document before writing.
- Pure calculation code additionally normalizes malformed or duplicate source rows so duplicated IDs/fingerprints cannot inflate progress or history.

No records are written to `users`, `quranGoals`, `azkarProgress`, or Phase 4 progress documents by this feature.

## 7. Security and Firestore Rules

Rules were added in source only (not deployed):

```
match /dailyChallengeCompletions/{completionId} {
  allow read: if isAuthenticated() && resource.data.userId == request.auth.uid;
  allow create: if isAuthenticated() &&
    request.resource.data.userId == request.auth.uid &&
    request.resource.data.keys().hasAll([...]) &&
    request.resource.data.challengeId in [...allowed IDs...] &&
    request.resource.data.dateKey is string &&
    request.resource.data.completedAt is string &&
    request.resource.data.timezoneOffsetMinutes is number;
  allow update: if isAuthenticated() && resource.data.userId == request.auth.uid &&
    request.resource.data.diff(resource.data).affectedKeys().hasOnly([]);
  allow delete: if false;
}
```

Security notes:

- Reads are strictly owner-only; the page passes only the authenticated UID.
- Guests never call the completion service.
- Updates are limited to harmless no-ops (a repeated deterministic write); clients cannot change history.
- Deletes are denied; existing challenge history is preserved.
- Existing `users` rules remain untouched, and no new client-side `totalPoints`/`streak` write was introduced.
- No rules were deployed; runtime Firebase permission behavior was not verified.

## 8. Files Created

- `src/lib/dailyChallengeTypes.ts` - shared challenge/completion/history types.
- `src/lib/dailyChallengeCatalog.ts` - six challenge definitions and reference labels.
- `src/lib/dailyChallengeCalculations.ts` - pure date, ID, state, dedupe, and history functions.
- `src/lib/dailyChallengeService.ts` - owner-scoped Firestore load/complete adapter.
- `src/components/DailyChallengesSection.tsx` - reusable challenge UI.
- `src/lib/dailyChallengeCalculations.test.ts` - 8 calculation tests.
- `src/components/DailyChallengesSection.test.tsx` - 4 component tests.
- `src/pages/QuranChallengePage.test.tsx` - 1 integration test for the unified page.
- `docs/ai-handoff/PHASE_5_1_DAILY_CHALLENGES.md` - this report.

## 9. Files Modified

- `src/pages/QuranChallengePage.tsx` - added the unified section, new header, guest safeguards, and preserved the existing goal tracker.
- `src/App.tsx` - added `/daily-challenges` and made `/quran-challenge` share the same public page.
- `src/components/QuickActions.tsx` - replaced the old Quran-goal action with Daily Challenges.
- `src/contexts/LanguageContext.tsx` - added English and Arabic Phase 5.1 strings.
- `firestore.rules` - added owner-only `dailyChallengeCompletions` rules (source only).
- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md` - updated Phase 5 status and data model notes.

No existing lesson, quiz, Quran goal, Azkar, auth, or community service logic was rewritten.

## 10. Testing Results

### Automated / code-level tests

`bun run test`: **6 files, 33 tests passed**.

New coverage:

- Device-local date keys and day transitions.
- Deterministic completion IDs and stable daily focus.
- Empty state with no fabricated progress.
- Active/available/completed status and daily percentage.
- Filtering today's completions only.
- Duplicate and malformed completion normalization.
- Chronological history sorting and result cap.
- Catalog/reference integrity (no stored quotations).
- Guest browsing without completion actions.
- Authenticated load, completion, reopening, and feedback.
- Duplicate records not double-counted in the UI.
- Load error and retry.
- Arabic RTL rendering.
- Unified `QuranChallengePage` integration and preserved goal section.

### Build

`bun run build`: **passed**. `QuranChallengePage-*.js` was regenerated with the new section. Only pre-existing browserslist/chunk-size warnings remain.

### Lint

`bun run lint`: still reports **20 pre-existing errors and 12 warnings** in unrelated pre-existing files. No lint diagnostics remain for Phase 5.1 files.

### Runtime testing not performed

- No authenticated browser session against real Firebase.
- No deployed-rules test, emulator, or `@firebase/rules-unit-testing` run.
- No physical device or responsive device QA.
- No scholar review of challenge wording or references.
- Component tests are jsdom-based code-level checks only.

## 11. Remaining Limitations

- Challenge completion is self-reported; the app does not verify that the real-world act occurred.
- Religious references are labels only and require qualified scholarly review; no direct source text is shown.
- The existing `quranGoals` record stores current progress, not a daily event log, so old per-day Qur'an-goal history is not reconstructed.
- Completion history is queried from the most recent 100 records and displays the latest 5.
- Device-local day boundaries mean the same UTC instant can belong to different calendar days on different devices.
- No SAS or streak award is attached to these challenges, avoiding the already-documented client-side score rule restriction.
- Full browser/Firebase runtime verification, deployed rules testing, and scholarly content review remain outstanding.
