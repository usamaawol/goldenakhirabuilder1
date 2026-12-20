# Golden Ahkira — Android TWA Project

Android Trusted Web Activity (TWA) project for **Golden Ahkira**, initialized with **Bubblewrap 1.28.1** from the live production PWA manifest (`https://goldenakhirabuilder1.vercel.app/manifest.json`).

> **Status:** Initialized (`Phase 2.2`). Ready for Phase 2.3 (upload keystore / Play App Signing coordination, `assetlinks.json`, and signed AAB build).

## 1. Confirmed TWA Configuration

| Field | Value |
| --- | --- |
| Application ID (`packageId`) | `io.github.usamaawol.goldenakhira` |
| App Name (`name`) | `Golden Ahkira` |
| Launcher Name (`launcherName`) | `GoldenAhkira` |
| Production Host (`host`) | `goldenakhirabuilder1.vercel.app` |
| Start URL (`startUrl`) | `/` |
| Display / Orientation | `standalone` / `portrait-primary` |
| Theme / Background Color | `#0A362B` / `#0A362B` |
| Launcher Icon (`iconUrl`) | `https://goldenakhirabuilder1.vercel.app/icon-512.png` |
| Maskable Icon (`maskableIconUrl`) | `https://goldenakhirabuilder1.vercel.app/icon-maskable-512.png` |
| Shortcuts | `Azkar` (`/azkar`), `Quran` (`/quran`) |
| Compile / Target / Min SDK | `36` / `36` / `24` |

## 2. Generated Project Structure

- [`twa-manifest.json`](./twa-manifest.json) — Bubblewrap TWA project manifest
- [`manifest-checksum.txt`](./manifest-checksum.txt) — Checksum of `twa-manifest.json`
- [`app/build.gradle`](./app/build.gradle) — Android application build configuration (`namespace` & `applicationId`: `io.github.usamaawol.goldenakhira`)
- `app/src/main/` — Android manifest, generated launcher/splash/shortcut drawables, and TWA launcher activity configuration
- `build.gradle`, `settings.gradle`, `gradle.properties`, `gradlew`, `gradle/wrapper/` — Gradle wrapper & project build files
- `store_icon.png` — Play Store 512×512 icon downloaded by Bubblewrap
- [`twa-manifest.template.json`](./twa-manifest.template.json) — Pre-initialization configuration template preserved from Phase 2.2 preparation

## 3. Signing & Digital Asset Links (Pending Phase 2.3)

- **No keystore has been generated yet.** `twa-manifest.json` references the planned path `android/android.keystore` (alias `android`), which does not exist yet.
- **Git exclusions:** `.keystore`, `.jks`, `android-keystore`, and `keystore.properties` are excluded via [`.gitignore`](../.gitignore). Never commit signing keys, passwords, or credentials.
- **Digital Asset Links:** `public/.well-known/assetlinks.json` has not been created yet. It must be configured using the **Play App Signing SHA-256 certificate fingerprint** provided by the publisher's Google Play Console (not the upload key fingerprint).

## 4. Verified Debug Build Procedure (Phase 2.3)

Debug builds can be compiled without release signing credentials (Android uses its auto-generated local debug keystore):

```bash
cd android
JAVA_HOME=/usr/lib/jvm/java-17-openjdk ANDROID_HOME=/home/usama/Android/Sdk ./gradlew assembleDebug
```

- **Verified toolchain:** Gradle `8.11.1`, JDK `17.0.21.1` (`/usr/lib/jvm/java-17-openjdk`), Android SDK `36` (`compileSdkVersion 36`, `targetSdkVersion 36`, `minSdkVersion 24`), Build-Tools `35.0.0` / `36.0.0`.
- **Output:** `android/app/build/outputs/apk/debug/app-debug.apk` (gitignored).
- **Release AAB (`bundleRelease` / `bubblewrap build`):** Still requires release upload-keystore credentials and Play App Signing SHA-256 `assetlinks.json` configuration.

## 5. Native Offline Azan & Full-Screen TWA Verification

- **Native Offline Azan:** Implemented in `AzanConfigStore.java`, `PrayerTimeCalculator.java`, `AzanScheduler.java`, `AzanAlarmReceiver.java`, `AzanPlaybackService.java`, and `BootReceiver.java` using bundled `res/raw/makkah_azan.mp3`. Web settings synchronize over the TWA's AndroidX `CustomTabsSession` postMessage channel; the main page is never redirected or opened in another window. A valid saved location is required, and unchanged settings do not reschedule alarms.
- **Background playback access:** Android 12 and newer require the user to allow exact alarms for reliable prayer-time delivery. If access is declined or revoked, the app can only schedule inexact fallback alarms, which may be delayed and may not be permitted to start background Azan playback. Android TWA prayer alarms and notifications are native; browser JavaScript timers are retained for non-TWA web sessions.
- **PostMessage deployment requirement:** The local `public/.well-known/assetlinks.json` declares `delegate_permission/common.use_as_origin`, and the Android app requests that relation. The production site's asset links and JavaScript bundle must be updated separately before this bridge can be verified against the production TWA. No production deployment is part of this local change.
- **Full-Screen TWA (`assetlinks.json`):** The app bar appears until `https://goldenakhirabuilder1.vercel.app/.well-known/assetlinks.json` serves the matching signing SHA-256 fingerprint for `io.github.usamaawol.goldenakhira`.
  - For **local debug** testing only: inspect `~/.android/debug.keystore` with `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android`.
  - For **Play Store production**: use the **Play App Signing SHA-256 fingerprint** from Google Play Console.
