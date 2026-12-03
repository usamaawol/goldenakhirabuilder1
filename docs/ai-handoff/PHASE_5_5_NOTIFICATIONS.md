# Phase 5.5: Notifications — Implementation Report

## 1. Scope and outcome

Phase 5.5 adds a unified, user-controlled notification settings experience at `/notifications`, linked from the existing Profile settings card. It reuses the Phase 2.3 prayer reminder system rather than replacing it, and upgrades the older fixed azkar reminder chain into a single managed local scheduler with explicit preferences, quiet hours, localization, and duplicate prevention.

No genuine push backend was added. There is no Firebase Cloud Messaging client, VAPID key, Web Push subscription, Cloud Function, server scheduler, paid service, billing change, deployment, or GitHub push. Firestore rules and production Firebase configuration were not changed. Phase 6 was not started.

## 2. Mandatory preparation and reuse review

Before changing code, the following were inspected:

- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md` and all Phase 5 handoffs (`PHASE_5_1_DAILY_CHALLENGES.md`, `PHASE_5_2_PERSONAL_JOURNAL.md`, `PHASE_5_3_IMPROVED_SAS.md`, `PHASE_5_4_COMMUNITY_IMPROVEMENTS.md`).
- Phase 2 prayer implementation: `PHASE_2_2_PRAYER_TIMES.md`, `PHASE_2_3_PRAYER_REMINDERS.md`, `src/lib/prayerService.ts`, `src/lib/prayerNotificationService.ts`, `src/hooks/usePrayerTimes.ts`, `src/components/PrayerTimesDisplay.tsx`, and `src/components/PrayerTimesCard.tsx`.
- Notification-related code: `src/lib/notificationService.ts`, `src/contexts/AuthContext.tsx`, and all notification-related component/service references.
- PWA/service worker: `public/sw.js`, `public/manifest.json`, `src/main.tsx`, `index.html`, and `vite.config.ts`.
- Firebase configuration and security: `src/lib/firebase.ts`, `firestore.rules`, `firebase.json`, `.firebaserc`, and the existing owner-scoped rule patterns for `users/{uid}` and other UID-keyed collections.
- Existing settings and preferences: `localStorage` keys `app-lang`, `prayer-settings`, `prayer-reminder-settings`, and `last-location`.

Three focused audits confirmed:

1. The existing prayer reminders are local `setTimeout` scheduling with either `registration.showNotification()` or `new Notification()`.
2. There is no FCM/Web Push client or server sender anywhere in the app; `messagingSenderId` exists in config only and is unused for messaging.
3. The old azkar reminders were triggered automatically after login through `AuthContext`, with no user controls, persistence, translation, quiet hours, or centralized timer registry.

## 3. Implemented functionality

### 3.1 Unified notification settings page

New route: `/notifications` (public/local; no `AuthGate`, because these preferences are device-local).

The page provides:

- Browser permission status: `Allowed`, `Not requested`, `Blocked`, or `Not supported`, with correct guidance for blocked/unsupported states.
- Explicit permission request button; no automatic permission prompt on login.
- Master enable/disable switch for unified local reminders.
- Quiet hours with start/end local times and deferral behavior.
- Azkar reminder controls: master toggle plus morning/evening/night toggles and times (defaults 06:00, 18:00, 22:00).
- Daily challenge reminder toggle and time (default 09:00).
- Learning/personal goal reminder toggle and time (default 20:00).
- A reused prayer-reminder panel that reads and writes the existing `prayer-reminder-settings` localStorage state.
- A visible limitation notice explaining that reminders are device-local and not background push.
- Full English/Arabic translations and RTL/LTR layout through the existing `LanguageProvider`.

### 3.2 Scheduler behavior

The unified scheduler handles only azkar, daily challenge, and learning goal reminders. It does **not** touch prayer timers.

- Times are interpreted in the device's local timezone via Luxon.
- A time that has already passed today is scheduled for tomorrow.
- Quiet hours are overnight-aware; a reminder inside the window is deferred to the end of the window.
- Each reminder uses a stable key such as `azkar-morning` or `daily-challenge`; a per-day fired marker is stored in localStorage so resyncs do not show the same reminder twice.
- Notifications use a stable `tag` so the browser can coalesce duplicates.
- After firing, the next occurrence is queued while the app remains open.
- Clearing/resyncing timers on preference, permission, or language changes prevents duplicate scheduling.
- Delivery uses `navigator.serviceWorker.ready.showNotification()` when available, with a direct `new Notification()` fallback.
- If permission is revoked while the app is open, the show path checks permission again and suppresses the notification.

### 3.3 Prayer reminder integration

The existing Phase 2.3 code remains the single source of truth for prayer reminders:

- `src/lib/prayerNotificationService.ts` unchanged.
- `src/hooks/usePrayerTimes.ts` still owns `prayer-reminder-settings`, `prayer-settings`, and `last-location`, and still schedules prayer timers.
- `PrayerTimesDisplay.tsx` keeps its Notifications tab; its controls were extracted into `PrayerReminderSettingsPanel.tsx` and reused on `/notifications`.
- `usePrayerTimes` gained an optional `autoFetchLocation` flag. The unified page passes `false`, so it reuses saved location/settings without triggering a new geolocation prompt. The prayer page still uses the default full behavior.

There are no second prayer toggles, no second storage key, and no second prayer scheduler.

### 3.4 Permission model

- `notificationService.ts` now exposes support-aware status helpers and no longer contains the old hardcoded `scheduleDailyReminders()` chain.
- `AuthContext.tsx` no longer requests notification permission or starts azkar reminders automatically after sign-in.
- Permission is requested from a user gesture: the notification page button or turning the master switch on from `default`.
- Denied state shows browser-settings guidance and no misleading enable button.
- Prayer reminders keep their original explicit “Allow reminders” control in their own panel.

## 4. Architecture and files changed

### New files

- `src/lib/notificationPreferences.ts` — typed local preferences, defaults, normalization, and fired-reminder markers.
- `src/lib/localNotificationService.ts` — pure time/quiet-hour helpers plus a single timer-registry scheduler.
- `src/contexts/notificationContext.ts` — context definition and `useNotifications()` hook.
- `src/contexts/NotificationContext.tsx` — provider that persists preferences and syncs the scheduler.
- `src/components/PrayerReminderSettingsPanel.tsx` — extracted reusable Phase 2.3 prayer controls.
- `src/pages/NotificationsPage.tsx` — unified responsive EN/AR settings page.
- `src/lib/notificationPreferences.test.ts` — 5 tests.
- `src/lib/localNotificationService.test.ts` — 5 tests.
- `src/contexts/NotificationContext.test.tsx` — 1 test.
- `src/pages/NotificationsPage.test.tsx` — 4 tests.
- `docs/ai-handoff/PHASE_5_5_NOTIFICATIONS.md` — this report.

### Modified files

- `src/lib/notificationService.ts` — support-aware permission status; removed old unmanaged azkar chain.
- `src/contexts/AuthContext.tsx` — removed automatic permission prompt and reminder scheduling.
- `src/App.tsx` — added `NotificationProvider` and the `/notifications` route.
- `src/pages/ProfilePage.tsx` — added the notification settings row/link.
- `src/components/PrayerTimesDisplay.tsx` — uses the extracted reusable prayer panel.
- `src/hooks/usePrayerTimes.ts` — optional `autoFetchLocation` for reuse from settings.
- `src/contexts/LanguageContext.tsx` — added EN/AR notification translation keys.
- `public/sw.js` — added a same-origin `notificationclick` handler that focuses/opens the app route. This is not a push handler.
- `src/test/setup.ts` — deterministic in-memory `localStorage` and `ResizeObserver` stubs for jsdom-only tests.
- `emulator/browserCommunity.mjs` — added four authenticated browser checks for the new settings UI.
- `docs/ai-handoff/GOLDEN_AKHIRA_MASTER_CONTEXT.md` — roadmap/verification update.

No Firestore rules, production Firebase config, package dependency, Cloud Function, or payment-related files were changed.

## 5. Notification delivery categories

| Category | Status in this phase |
|---|---|
| Foreground/browser notifications | Supported while the page JavaScript context runs, using `new Notification()` or service-worker `showNotification()`. |
| Local scheduled notifications while app/browser is active | Supported through in-page timers, recreated on app load and resynced on preference changes. |
| Genuine background push notifications | **Not supported.** No FCM/Web Push client, token/VAPID subscription, server sender, or background handler exists. |
| Delivery while closed/killed | **Not guaranteed and not implemented.** Timers do not survive the page context. |
| Missed reminders while closed | Not replayed; the app only schedules future occurrences when opened again. |

## 6. Security and data handling

- Preferences are stored only in browser `localStorage` under `unified-notifications-preferences-v1`; fired markers use `unified-notifications-fired-v1`.
- No Firestore collection was introduced. Therefore no new owner-scoped rules were required, and no privileged/system/admin notification record can be written by a client.
- Stored data contains booleans and `HH:mm` strings only; no email, UID, name, location, device token, or message content is persisted.
- Existing Firestore deny-all fallback, post/comment/like/report rules, journal/SAS privacy, and owner boundaries are unchanged.
- No client authorization check was moved to the browser or bypassed.
- Service-worker notification URLs are restricted to the app's own origin by the new click handler.
- No production project, account, deployment, billing, or external notification service was used.

## 7. Tests and exact results

Final verification commands were run from the repository root on 2026-11-30. Emulator commands used the local JRE at `/tmp/opencode/jre21/bin` because this environment has no system Java. All commands exited 0.

```
npm run lint
  → no ESLint problems

npx tsc --noEmit -p tsconfig.app.json
  → no diagnostics

npm test
  → 23 test files passed, 131 tests passed
    (baseline before Phase 5.5: 19 files, 116 tests)

PATH=/tmp/opencode/jre21/bin:$PATH npm run test:emulator
  → 1 test file passed, 22/22 Firestore rules tests passed (7.37s)

PATH=/tmp/opencode/jre21/bin:$PATH npm run test:emulator:browser
  → BROWSER_PASS 26, headless Chromium 158.0.8127.88

npx vite build --outDir /tmp/opencode/goldenakhira-build-phase-5-5-notifications --emptyOutDir
  → built in 22.45s; repository dist/ untouched; no demo-project,
    emulator-host, or emulatorAuth strings in the output bundle
```

Expected stderr in `npm test` came from existing deliberate error-path tests.

### What was verified

- Preferences default safely, normalize malformed/partial localStorage values, and round-trip valid values.
- Quiet-hour detection handles overnight windows and defers to the window end.
- Future/next-day local-time scheduling works; disabled master and denied permission produce no timers.
- A due reminder fires once per local day and is not duplicated by a resync.
- The provider persists changes and re-syncs the scheduler on permission changes.
- EN controls and AR RTL labels render in jsdom; the denied permission state has no misleading button.
- In headless Chromium against demo emulators, two emulator users still completed all 22 existing community workflows; the new four checks confirmed Arabic notification settings with RTL, reuse of the existing prayer panel, English master/quiet/daily toggles, and localStorage persistence with no privileged record.
- The 22 emulator rule tests still pass unchanged, confirming existing security boundaries were preserved.

### What was not verified

- Actual OS/browser notification banners were not visually inspected; unit tests assert that the correct show method is called with the correct tag/URL.
- Human/manual UI review and real-device testing were not performed.
- Background delivery after closing the browser/app was explicitly not tested because it is not implemented.
- Admin moderation UI was not exercised; there is no admin UI in this phase.

## 8. Remaining limitations

- Local notifications only work while the app page context is alive. Background tabs may be throttled by the browser.
- No FCM/Web Push, service-worker push event, VAPID key, server scheduler, or guaranteed background delivery exists.
- Quiet hours defer reminders only within an active page session; reminders missed while the app is closed are not replayed.
- `showNotification()` support and visual presentation vary by browser/platform; the direct `Notification` fallback is used when the service worker path rejects.
- Preferences are device-local and do not sync across devices or accounts. This is intentional because no trusted delivery backend exists.
- The existing Phase 2 prayer service still has no quiet-hours support and schedules only prayer times supplied by the current page session; it was deliberately preserved rather than rewritten.
- `index.html` and `src/main.tsx` both register `/sw.js`; this pre-existing duplication was left unchanged to avoid unrelated PWA behavior changes.
- Running emulator tests requires a Java 17+ runtime on `PATH`.

## 9. Recommended next steps

1. Perform a human review on real mobile and desktop browsers, including permission prompts, notification tap behavior, Arabic RTL layout, and quiet-hour timing.
2. If reliable delivery while closed is required, request explicit approval for a trusted push backend (FCM/Web Push plus a server sender), including billing/security review. Do not add it implicitly.
3. In a separate future phase, consolidate duplicate service-worker registration and add a single source of truth for all local/scheduled notification channels if new categories are introduced.
4. Keep the Phase 5.4 emulator limitations documented; this phase did not alter community security behavior.

## 10. Completion status

Phase 5.5 implementation and verification requirements are satisfied for the current architecture: unified local notification controls, existing prayer reminder reuse, EN/AR UI, explicit permission handling, quiet hours, duplicate prevention, focused tests, unchanged security rules, and a clean production build to `/tmp`. No deploy, push, billing change, production Firebase use, or Phase 6 work occurred.
