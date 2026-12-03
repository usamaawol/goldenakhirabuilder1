# Golden Akhira Master Context

## 1. Project Overview and Purpose
**Golden Akhira Builder** is a faith-focused Progressive Web App (PWA) designed to help Muslims build consistent Islamic habits. It gamifies spiritual progress through a Spiritual Achievement Score (SAS), activity streaks, and community engagement. The app provides tools for Quran reading, Azkar tracking, and setting personal religious goals.

## 2. Technology Stack and Architecture
- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS with `shadcn/ui` components
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Backend/Database**: Firebase (Cloud Firestore, Authentication, Analytics)
- **State Management**: React Context (Auth, Language) and TanStack Query (limited usage)
- **Routing**: React Router DOM v6
- **PWA**: Custom Service Worker (`sw.js`) and Web App Manifest

## 3. Project Directory Structure
- `docs/ai-handoff/`: Persistent documentation for AI agents.
- `public/`: Static assets, `manifest.json`, `sw.js`, and `quran-text.json`.
- `src/components/`: Reusable UI and domain-specific components.
  - `ui/`: shadcn/ui base components.
- `src/contexts/`: Global state providers (Auth, Language).
- `src/hooks/`: Custom React hooks.
- `src/lib/`: Service logic and Firebase integrations.
- `src/pages/`: Main application screens.
- `src/test/`: Vitest configuration and example tests.

## 4. Existing Pages, Components, and Features
- **Index (Home)**: Dashboard with prayer times, a derived activity-based SAS preview, and quick actions.
- **Quran Reader**: 604-page Madinah Mushaf-style reader (browsable by page, surah, juz) with integrated ayah-by-ayah audio recitation (play/pause, seek, next/previous, repeat, loading/error states), multiple selectable reciters (persistent preference), memorization/revision range tracking, and personal ayah bookmarks/notes.
- **Daily Challenges**: Six practical, source-referenced daily habits across Qur'an, Salah, Dhikr, Dua, Islamic learning, and good character (`/daily-challenges`), with owner-scoped completion history. The original Qur'an reading goal tracker (daily/weekly/monthly) is preserved inside this page. Eligible completions feed the derived SAS display.
- **Personal Journal**: Private, authenticated-only reflections at `/journal` with categories, search/date filters, full-entry viewing, revision-protected edits, and owner-scoped `journalEntries`. Verse-attached Quran notes remain separate in the reader. Journal entries earn no SAS points.
- **Azkar**: Daily remembrance routines (Morning, Evening, Sleep, After-Salah). Eligible completion records feed the derived SAS display; no client score write occurs.
- **Community**: Newest-first post feed with author/timestamps, observable loading/empty/error/refresh states, a latest-20 cap, authenticated create/edit/delete, owner-scoped like/unlike, comment add/delete, and moderation-ready reports with EN/AR UI (Phase 5.4).
- **Leaderboard**: Rankings based on stored Spiritual Achievement Score (SAS) fields with a notice that this is not a verified activity-based ranking.
- **Profile**: User settings, derived activity-based SAS with transparent breakdown, and referral management.
- **Qibla Compass**: High-accuracy direction finder for Makkah (Phase 2.1).
- **Prayer Times**: Location-aware daily prayer schedule with countdowns (Phase 2.2).
- **Prayer Reminders**: Granular notification system for daily prayers with customizable offsets (Phase 2.3).
- **Hijri Calendar**: Monthly lunar calendar with Islamic occasions and date adjustments (Phase 2.4).
- **Dua Library & Tasbih**: Authentic supplications and a digital dhikr counter (Phase 2.5).

## 5. Firebase Architecture and Integrations
- **Authentication**: Google Provider via Firebase Auth.
- **Firestore Collections**:
  - `users`: Profile data, stored SAS/streak fields (client-immutable), and roles. Phase 5.3 derives a display-only SAS from source records instead of writing these fields.
  - `posts`: Community content (comments stored as an internal array). Phase 5.4 adds strict emulator-validated rules, validated owner edits, a 300-comment cap with verbatim-preservation checks on append, and author snapshots instead of per-post user lookups.
  - `posts/{postId}/likes/{userId}`: owner-scoped like identities; like counts are derived, never stored as mutable counters (Phase 5.4, rules emulator-validated and undeployed).
  - `postReports/{postId}_{reporterId}`: append-only `open` reports with admin-controlled moderation fields; reads compare the stored `reporterId`, not an ID suffix (Phase 5.4, rules emulator-validated and undeployed).
  - `quranGoals`: User reading targets.
  - `azkarProgress`: Daily completion tracking.
  - `referrals`: User referral records.
  - `fivePillarsProgress/{userId}`, `islamicLearningProgress/{userId}`, `islamicQuizAttempts/{attemptId}`, `islamicLearningGoals/{userId}`: private Islamic Education progress, attempts, and optional goals (Phase 4.1-4.4). Dashboard analytics are derived from these source records; no aggregate document is stored.
   - `dailyChallengeCompletions/{userId_dateKey_challengeId}`: private per-day challenge completions (Phase 5.1). Deterministic IDs prevent duplicates; progress and history are derived from these records.
   - `journalEntries/{entryId}`: private personal reflections (Phase 5.2). Owner-only rules, optional categories, UTC ISO timestamps, and monotonic revisions prevent stale cross-device overwrites; no aggregate document is stored.
- **Persistence**: IndexedDB persistence enabled for Firestore.

## 6. Authentication and Authorization Approach
- **AuthGate**: Component wrapper to restrict access to authenticated users.
- **AuthContext**: Manages user session and Firestore profile syncing.
- **Roles**: Simple `user` | `admin` role system stored in user documents.

## 7. Current PWA Implementation
- **Manifest**: Located at `public/manifest.json`. Currently uses "Ramadan Faith" branding.
- **Service Worker**: Custom implementation in `public/sw.js` using Cache API.
- **Offline Behavior**: Static assets and recent Firestore data are cached.

## 8. Existing Design System and Styling Conventions
- **Theme**: Premium Islamic aesthetic (Emerald Green `#103C32`, Gold `#D5B66D`, Ivory `#F6F3EA`). 24px corner radii, glassmorphism, and premium shadows. (Established in Phase 1.3).
- **Colors**: Uses CSS variables defined in `index.css`.
- **Components**: Heavy reliance on `shadcn/ui` and `lucide-react`. Updated with premium design tokens in Phase 1.3.

## 9. Known Bugs and Incomplete Features
- **Community Scaling**: Comments remain stored as an array in post documents. Phase 5.4 caps the array at 300 in emulator-validated rules, but the 1 MB document-size risk remains and a subcollection migration is still deferred.
- **Feed Author Lookups**: Resolved in Phase 5.4: `getPosts` uses the validated post author snapshot instead of reading `users/{uid}` for every post.
- **PWA Shortcuts**: `manifest.json` shortcuts use `?page=...` instead of actual paths.
- **Notifications**: Scheduled via `setTimeout`, which is not persistent.
- **Quran Reader UI**: Improved with audio playback, reciter selection, memorization/revision tracking, personal bookmarks/notes, and offline-ready Quran text foundation; still lacks advanced features (tafsir/translations, full offline audio library management, spaced-repetition scheduling).
- **Islamic Education**: Phase 4.1 Five Pillars preserved (`/five-pillars`). Phase 4.2 Structured Islamic Learning implemented (`/islamic-learning`, 5 tracks/15 lessons, basic completion, `islamicLearningProgress/{userId}`). Phase 4.3 Authentic Islamic Quizzes implemented (`/islamic-quizzes`) with 48 verified-draft questions (8/domain across 6 domains), 6 modes, deterministic scoring, review/explanations/sources, and optional `islamicQuizAttempts/{attemptId}`. Phase 4.4 learning-progress dashboard implemented (`/learning-progress`) with derived lesson/quiz analytics, subject progress, continue learning, history, optional goals (`islamicLearningGoals/{userId}`), and event-based achievements. Firestore rules for Phases 4.1-4.4 are source-updated but **not deployed**. Phase 5.1 Daily Challenges are implemented at `/daily-challenges` by extending the existing Qur'an challenge page with six sourced, optional daily habits, progress, categories, completion history, and owner-only `dailyChallengeCompletions/{userId_dateKey_challengeId}` records (rules source-updated, not deployed). Phase 5.2 Personal Journal is implemented at `/journal` with private `journalEntries/{entryId}` records, owner-only source rules, search/filters, and revision-protected editing (not deployed). Phase 5.3 replaces blocked client score writes with a transparent, owner-scoped, derived SAS display and an inert backend-ready award boundary; Firestore rules were hardened only in source (streak writes, Azkar reads, deterministic daily-challenge IDs) and not deployed. Phase 5.4 Community Improvements are implemented at `/community` with a capped chronological feed, loading/empty/error/refresh states, EN/AR labels and RTL, authenticated owner-only post editing/deletion with confirmations, deterministic like/unlike counts, bounded comments, and append-only `postReports` with admin-controlled moderation fields. Firestore rules were hardened (post schema/edit validation, comment validation, likes, reports) and then validated across two passes with 22 real Firestore-emulator rules tests plus 22 automated headless-Chromium checks using two emulator users; the second pass fixed multi-comment append, comment-subcollection author impersonation, and ID-suffix-based report reads. No deployment occurred. Scholarly review, full Arabic educational-content localization, and production Firebase/manual device verification are still pending.

## 10. Technical Debt and Architectural Concerns
- **Hardcoded Data**: Azkar lists are hardcoded in the `AzkarPage.tsx` component.
- **Security Rules**: Resolved insecure `write` permissions for `quranGoals`, `posts` updates, and `referrals` access in Phase 1.2. Further hardened in Phase 1.2.1 and verified in Phase 1.2.2.
- **SAS/Streak Integrity**: Locked at the database level; direct client-side updates are blocked. Phase 5.3 removed the blocked writes and added an owner-scoped derived SAS for display only. A trusted backend/Cloud Function is still required for authoritative, idempotent awarding and verified rankings.
- **State Management**: Mixing `useState` with TanStack Query without a clear strategy.
- **Profile Updates**: Uses `window.location.reload()` instead of reactive updates.

## 11. Phase 1 Redesign Decisions
- **Visual Direction**: Based on "NurSalam" and "Quran Flow" references—premium, clean, and modern Islamic aesthetic.
- **Color Palette (Emerald & Gold)**:
  - **Emerald Green**: `#103C32` (Primary brand, headers, main actions).
  - **Gold**: `#D5B66D` (Accents, rewards, highlights).
  - **Ivory/Off-white**: `#F6F3EA` (Light mode backgrounds, card surfaces).
  - **Deep Green/Navy**: `#173D32` (Dark mode backgrounds).
  - **Supporting Colors**: Soft gradients (Ivory to White, Deep Green to Emerald).
- **Typography**:
  - **English**: `Cairo` (Modern, clean, great readability).
  - **Arabic**: `Amiri` or `Traditional Arabic` (Elegant, traditional feel for Quranic text).
  - **Hierarchy**: Large, bold headings with generous letter spacing; clear separation between English labels and Arabic content.
- **Design Components**:
  - **Cards**: Soft shadows, 24px corner radius, subtle gold borders.
  - **Navigation**: Floating bottom navigation bar with glassmorphism (blur) effects.
  - **Icons**: Dual-tone or filled icons with primary color accents.
  - **Quran Experience**: Paper-like background (Ivory), high-contrast Arabic text, distraction-free reading mode.
- **Animations**: Subtle fade-ins, scale transitions for buttons, and smooth page transitions using Framer Motion.
- **Dark Mode**: High-contrast deep green backgrounds with gold accents; avoiding pure black for a more premium feel.

## 12. Complete Development Roadmap
1. **Phase 1**: UI/UX Transformation & Technical Audit (Completed).
2. **Phase 2**: Islamic Daily Utilities (In Progress).
   - **Phase 2.1**: Qibla Compass (Completed).
    - **Phase 2.2**: Prayer Times & Notifications (Completed).
    - **Phase 2.3**: Prayer Reminders (Completed).
    - **Phase 2.4**: Hijri Calendar & Events (Completed).
    - **Phase 2.5**: Dua Library & Digital Tasbih (Completed).
3. **Phase 3**: Quran Experience (Audio, Bookmarks, Notes).
   - **Phase 3.1**: Quran Audio Recitation (Completed).
   - **Phase 3.2**: Multiple Quran Reciters (Completed).
   - **Phase 3.3**: Quran Memorization and Revision (Completed).
   - **Phase 3.4**: Quran Bookmarks and Notes (Completed).
   - **Phase 3.5**: Offline Quran Experience (Completed).
4. **Phase 4**: Islamic Education (Lessons, Quizzes, Progress) - **implementation-complete; runtime verification outstanding**.
   - **Phase 4.1**: The Five Pillars of Islam (Completed). Preserved.
   - **Phase 4.2**: Structured Islamic Lessons (Completed - introductory). Preserved.
   - **Phase 4.3**: Authentic Islamic Quizzes (Completed - draft bank). 48 questions, 6 domains, 6 modes, attempt storage source rules.
   - **Phase 4.4**: Comprehensive Learning Progress (Completed - implementation and code-level tests). Unified dashboard derives analytics from existing source records; goals/achievements added; rules source-updated only. See `PHASE_4_4_LEARNING_PROGRESS.md`.
5. **Phase 5**: Daily Engagement.
   - **Phase 5.1**: Daily Challenges (Completed - implementation and code-level tests). Existing Qur'an challenge page extended with six practical challenges, categories, details, daily progress, completion history, and source-only owner rules. See `PHASE_5_1_DAILY_CHALLENGES.md`.
   - **Phase 5.2**: Personal Journal (Completed - implementation and code-level tests). Private `/journal` with full CRUD, search/filters, optional categories, exact Arabic text preservation, revision-protected edits, and source-only owner rules. See `PHASE_5_2_PERSONAL_JOURNAL.md`.
   - **Phase 5.3**: Improved SAS (Completed - implementation and code-level tests; trusted scoring infrastructure pending). Derived, transparent, owner-scoped activity score with documented rules, de-duplication, local-day streaks, EN/AR UI, and no client score/streak writes. A subsequent code-quality cleanup fixed all baseline ESLint/TypeScript issues; see `PHASE_5_3_IMPROVED_SAS.md` section 14.
   - **Phase 5.4**: Community Improvements (Completed - implementation, code-level tests, emulator rules tests, and automated browser verification). Chronological capped feed, observable states, owner-only writes, derived like counts, and moderation-ready reports; see `PHASE_5_4_COMMUNITY_IMPROVEMENTS.md`.
   - **Phase 5.5**: Notifications (Completed - implementation, focused tests, unchanged emulator rules tests, and automated browser verification). Unified device-local reminder controls at `/notifications`, explicit browser permission handling, quiet hours, EN/AR UI, duplicate prevention, and reuse of the existing Phase 2.3 prayer reminder service; no push backend or deployment. See `PHASE_5_5_NOTIFICATIONS.md`.
6. **Phase 6**: Admin Dashboard (Completed - implementation, focused tests, emulator rules tests, automated browser verification, and production build). Protected `/admin` dashboard, analytics, feedback, educational publishing, user directory, community moderation, in-app announcements, EN/AR UI, and documented out-of-band first-admin provisioning. See `PHASE_6_ADMIN_DASHBOARD.md`.
7. **Phase 7**: Google Play Release (not started).

## 13. Important Implementation Constraints
- **Functional Preservation**: Do not remove Quran, Azkar, Goals, SAS, or Community features.
- **Security**: Never weaken Firestore rules.
- **Admin provisioning**: Do not add in-app role promotion. The first administrator must be provisioned out-of-band by a trusted operator; Firestore rules remain authoritative.
- **Secrets**: Do not expose API keys or private user data in docs.

## 14. Testing and Verification Commands
- `npm run dev`: Start local development server.
- `npm run test`: Run Vitest test suite.
- `npm run test:emulator`: Run Firestore rules tests against the local emulator demo project.
- `npm run test:emulator:browser`: Run authenticated community workflows in headless Chromium against local Auth/Firestore emulators.
- `npm run build`: Build for production.
- `npx tsc --noEmit -p tsconfig.app.json`: Typecheck the app without emitting files.

### Latest verified checks (Phase 6, 2026-11-30)
Run with a local JRE on `PATH`: `PATH=/tmp/opencode/jre21/bin:$PATH`. This environment has no system Java; the Firestore emulator JAR is cached in `~/.cache/firebase/emulators/`.
- `npm run lint`: exit code 0, no problems.
- `npx tsc --noEmit -p tsconfig.app.json`: exit code 0, no diagnostics.
- `npm test`: exit code 0, 29 test files passed, 146 tests passed, no failures.
- `npm run test:emulator`: exit code 0, 29/29 emulator rule tests passed.
- `npm run test:emulator:browser`: exit code 0, `BROWSER_PASS 48`, headless Chromium, no page errors.
- `npx vite build --outDir /tmp/opencode/goldenakhira-build-phase6-load-failure-fix --emptyOutDir`: exit code 0, built in 12.58s; repository `dist/` untouched; output bundle contains no emulator/demo-project strings.

A Phase 6 follow-up fixed the `Not measurable` / `غير قابل للقياس` admin-control label regression. The root cause was semantic reuse of the analytics-limitation translation as the generic load/action/missing-value fallback across all admin pages. Load errors now use `adminLoadError`, failed actions use `adminActionError`, missing values use `adminUnknown`, and `adminNotMeasurable` appears only in the Analytics definitions card with its explanation. Firestore rules and analytics calculations were unchanged; browser assertions now verify action labels in English and Arabic across every admin section.

A second Phase 6 follow-up fixed the actual Admin Dashboard data-loading failure. The production app targets `faithapp-e701c`, but the Phase 6 Firestore rule source was never deployed, so `analyticsEvents`, `feedback`, `educationalContent`, `announcements`, and internal-note reads fall through to the legacy deny-all rule. Legacy-rule browser probes confirmed Firebase code `permission-denied` with message `false for 'list' @ L29` while `users/{uid}.role` read as `"admin"` and user/report/post queries succeeded. The app now maps Firestore error codes to semantic EN/AR messages (`src/lib/adminErrors.ts`), lists per-source errors instead of hiding all counts (`Promise.allSettled` in Overview), loads Users and supplementary activity independently, and has browser regressions for the exact denied calls, independent sections, and continued blocking of normal users. No missing index, missing collection, bad field/path, or role-recognition defect was found. Production rules/config were not changed; the owner must still deploy `firestore.rules` for production data loading to succeed.

Phase 6 preserved all Phase 5 boundaries, added trusted admin-only publishing/moderation/feedback/analytics collections with published-only public reads, and kept the deny-all fallback. It did not deploy, push, enable billing, add push/background notifications, add paid analytics, expose private user data, or start Phase 7. Firestore rules **source** changed but was not deployed; production Firebase configuration was not changed. Verification used only the `demo-goldenakhira` emulators, never production Firebase. First-admin provisioning remains out-of-band: the browser test uses a test-only emulator owner credential to stand in for a trusted operator, and no in-app promotion path exists. Automated emulator/browser verification is not a human/device review; deployed rules and real-device behavior were not verified. See `PHASE_6_ADMIN_DASHBOARD.md` for exact scope and limitations.

Historical verification: Phase 5.5 passed 22 emulator rules tests and `BROWSER_PASS 26`; Phase 5.4 passed 22 emulator rule tests and 22 browser checks after community privacy fixes. Those earlier rule edits and the new Phase 6 rule edits remain undeployed.

Historical Phase 5.4 verification: 22 emulator rules tests and 22 browser checks passed after fixes for multi-comment append, comment-subcollection author impersonation, and report-read privacy for UIDs containing `_`; those rule edits remain undeployed.

## 15. Instructions for Future AI Coding Agents
- Read `GOLDEN_AKHIRA_MASTER_CONTEXT.md` first, then the latest phase handoff (`PHASE_6_ADMIN_DASHBOARD.md`; `PHASE_5_5_NOTIFICATIONS.md` for notification history; `PHASE_5_4_COMMUNITY_IMPROVEMENTS.md` for community history).
- Check `PHASE_1_1_AUDIT_REPORT.md` for specific issue details.
- Follow the Emerald Green/Gold/Ivory design palette for all new UI.
- Ensure all new features are PWA-compatible and mobile-first.
