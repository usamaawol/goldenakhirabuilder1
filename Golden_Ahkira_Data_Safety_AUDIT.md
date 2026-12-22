# Golden Ahkira — Google Play Data Safety Audit

**Target files:**
- Corrected CSV: [Golden_Ahkira_Data_Safety_FINAL.csv](file:///home/usama/Downloads/goldenakhirabuilder1-main/Golden_Ahkira_Data_Safety_FINAL.csv) (`783` rows including the exact 5-column Google Play header)

---

## 1. Summary of Issues Found in the Rejected CSV

1. **Missing mandatory `Email address` collection purpose (failing field):**
   - `PSL_DATA_USAGE_RESPONSES:PSL_EMAIL:DATA_USAGE_COLLECTION_PURPOSE` had no `true` selection even though `PSL_EMAIL` was marked collected.
2. **Incomplete follow-up answers for selected data types:**
   - `PSL_USER_ACCOUNT` (`User IDs`) and `PSL_USER_INTERACTION` (`App interactions`) were marked `true` in `PSL_DATA_TYPES_*`, but all 19 of their `PSL_DATA_USAGE_RESPONSES` rows were left blank.
3. **Sample-template leftovers on `Approximate location` (`PSL_APPROX_LOCATION`):**
   - The rejected CSV left `PSL_APPROX_LOCATION` marked `true` along with `Shared=true`, `Required=true`, `Developer communications=true`, and `Advertising or marketing=true`.
   - In the actual codebase, GPS coordinates are processed **on-device only** (`localStorage` + local `adhan`/Qibla math) and are **never** transmitted off-device.
4. **Missing Email/Password account creation method:**
   - `PSL_SUPPORTED_ACCOUNT_CREATION_METHODS` only had `PSL_ACM_OAUTH=true`, omitting `PSL_ACM_USER_ID_PASSWORD=true` (`createUserWithEmailAndPassword` in `src/contexts/AuthContext.tsx`).
5. **Unsupported `Analytics` purpose on `Name` (`PSL_NAME`):**
   - `PSL_NAME` had `PSL_ANALYTICS=true` carried over from the sample CSV; display names are used for profile/community display and account management, not analytics.
6. **Missing `Other user-generated content` & `Device or other IDs`:**
   - Firestore stores user-created Community posts/comments, Journal entries, Quran bookmarks/notes/memorization, and Feedback (`PSL_USER_GENERATED_CONTENT`).
   - Firebase Analytics (`getAnalytics(app)`) and `analyticsEvents` (`sessionId`) collect `Device or other IDs` (`PSL_DEVICE_ID`).

---

## 2. Top-Level Declarations & Evidence

| Question ID | Value | Source Code Evidence |
|---|---|---|
| `PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA` | `true` | Optional Firebase Auth, Firestore user data, and Analytics (`src/lib/firebase.ts:38-58`). |
| `PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT` | `true` | All network calls use HTTPS/TLS (`https://goldenakhirabuilder1.vercel.app`, Firebase SDK, `https://cdn.islamic.network` in `src/hooks/useQuranAudio.ts:28-58`). |
| `PSL_ACM_USER_ID_PASSWORD` | `true` | User-facing Email/Password sign-up and sign-in form in `src/pages/AuthPage.tsx:112-177` calling `createUserWithEmailAndPassword` / `signInWithEmailAndPassword` (`src/contexts/AuthContext.tsx:309-318`). |
| `PSL_ACM_OAUTH` | `true` | User-facing `Sign in with Google` button in `src/pages/AuthPage.tsx:189-206` calling `signInWithRedirect` / `signInWithPopup` (`src/contexts/AuthContext.tsx:268,274,286`). Note: `AuthPage.tsx:214-225` also provides `Continue without signing in`. |
| `PSL_SUPPORT_DATA_DELETION_BY_USER` | `DATA_DELETION_YES` | In-app account deletion route `/delete-account` (`src/App.tsx:147`, `public/privacy-policy.html:196`). |
| `PSL_ACCOUNT_DELETION_URL` / `PSL_DATA_DELETION_URL` | `https://goldenakhirabuilder1.vercel.app/delete-account` | Dedicated account & data deletion page (`src/App.tsx:147`). |

---

## 3. Selected Data Types — Detailed Audit

> **Note on Sharing vs. Service Providers:** Google Firebase (Authentication, Cloud Firestore, Analytics) acts as the developer's infrastructure/service provider under Google Play's Data safety definitions. No personal data is sold or shared with third-party advertisers or data brokers, so **Shared** is `false` for all types.

### 1. `PSL_NAME` — Personal info / Name
- **Evidence:** `src/contexts/AuthContext.tsx:195` (`name: firebaseUser.displayName || "User"` stored in Firestore `users/{uid}`), `src/contexts/AuthContext.tsx:316` (`updateProfile(res.user, { displayName: name })`).
- **Collected / Shared:** Collected (`true`), Shared (`false`).
- **Ephemeral:** `false` (stored persistently in Firestore `users/{uid}`).
- **User Control:** **Optional** (`PSL_DATA_USAGE_USER_CONTROL_OPTIONAL`) — core features (Quran, Prayer Times, Qibla, Azkar, Islamic Education, offline downloads) work without signing in (`public/privacy-policy.html:157`).
- **Purposes:** `App functionality`, `Account management`.

### 2. `PSL_EMAIL` — Personal info / Email address *(Previously Failing Field)*
- **Evidence:** `src/contexts/AuthContext.tsx:196` (`email: firebaseUser.email || ""` stored in Firestore `users/{uid}`), `src/contexts/AuthContext.tsx:268,274,310,314` (Google OAuth & Email/Password Firebase Auth).
- **Collected / Shared:** Collected (`true`), Shared (`false`).
- **Ephemeral:** `false` (stored persistently in Firebase Auth & Firestore `users/{uid}`).
- **User Control:** **Optional** (`PSL_DATA_USAGE_USER_CONTROL_OPTIONAL`) — sign-in is optional.
- **Purposes:** `App functionality`, `Account management`.

### 3. `PSL_USER_ACCOUNT` — Personal info / User IDs
- **Evidence:** `src/contexts/AuthContext.tsx:175,193-204` (Firebase `uid`, `referralCode`, `referredBy` in Firestore `users/{uid}`); `src/lib/analyticsService.ts:116` (`userId` in `analyticsEvents`).
- **Collected / Shared:** Collected (`true`), Shared (`false`).
- **Ephemeral:** `false`.
- **User Control:** **Optional** (`PSL_DATA_USAGE_USER_CONTROL_OPTIONAL`).
- **Purposes:** `App functionality`, `Account management`.

### 4. `PSL_USER_INTERACTION` — App activity / App interactions
- **Evidence:** `src/lib/firebase.ts:56` (`getAnalytics(app)`); `src/lib/analyticsService.ts:109-127` (`trackAnalyticsEvent` writes `eventType`, `path`, `featureId`, `contentId` to Firestore `analyticsEvents` on navigation).
- **Collected / Shared:** Collected (`true`), Shared (`false`).
- **Ephemeral:** `false` (persisted in Firestore `analyticsEvents`).
- **User Control:** **Required** (`PSL_DATA_USAGE_USER_CONTROL_REQUIRED`) — runs automatically on route navigation without an in-app opt-out toggle.
- **Purposes:** `Analytics`.

### 5. `PSL_USER_GENERATED_CONTENT` — App activity / Other user-generated content
- **Evidence:**
  - Community posts, comments, likes, reports (`src/lib/communityService.ts:56,178,228,269,302`)
  - Private journal entries (`src/lib/journalService.ts:24,78,112`)
  - Quran bookmarks, notes, memorization ranges (`src/lib/quranBookmarkNoteService.ts:90,201`, `src/lib/quranMemorizationService.ts:80`)
  - Feedback submissions (`src/pages/FeedbackPage.tsx:46`)
- **Collected / Shared:** Collected (`true`), Shared (`false`).
- **Ephemeral:** `false`.
- **User Control:** **Optional** (`PSL_DATA_USAGE_USER_CONTROL_OPTIONAL`) — only collected when a signed-in user chooses to submit content.
- **Purposes:** `App functionality`.

### 6. `PSL_DEVICE_ID` — Device or other IDs / Device or other IDs
- **Evidence:** `src/lib/firebase.ts:56` (`getAnalytics(app)` uses Firebase Installation / App Instance IDs); `src/lib/analyticsService.ts:69-82,115` (`sessionId` generated in `localStorage` and written to Firestore `analyticsEvents`).
- **Collected / Shared:** Collected (`true`), Shared (`false`).
- **Ephemeral:** `false`.
- **User Control:** **Required** (`PSL_DATA_USAGE_USER_CONTROL_REQUIRED`).
- **Purposes:** `Analytics`.

---

## 4. Data Types Audited & Explicitly Excluded

- **Location (`PSL_APPROX_LOCATION`, `PSL_PRECISE_LOCATION`):** On-device only. `src/hooks/usePrayerTimes.ts:11,116,206` and `src/hooks/useQibla.ts:66,242,269` store coordinates solely in `localStorage` (`last-location`) and compute prayer times / Qibla locally. Never sent off-device.
- **Audio files (`PSL_AUDIO`):** Quran recitation (`src/hooks/useQuranAudio.ts:28-58`) and Azan (`src/lib/azanService.ts:136`) are outbound audio playback/caching, not microphone/voice recording.
- **Photos (`PSL_PHOTOS`):** `photoURL` in `src/contexts/AuthContext.tsx:204` is an OAuth profile avatar URL from Google Sign-In, not user photo uploads.
- **Local Azan & TWA Bridge:** Merged release `AndroidManifest.xml` (`android/app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml:34-39`) declares `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `FOREGROUND_SERVICE`, and `FOREGROUND_SERVICE_MEDIA_PLAYBACK` (for `AzanPlaybackService`), with **no** `ACCESS_BACKGROUND_LOCATION` and **no** `AD_ID` permission. TWA bridge messages are local device operations and do not transmit user data off-device.
- **Advertising:** Zero ad SDKs in `package.json` or `android/app/build.gradle`, and no `AD_ID` permission in the merged release manifest.
