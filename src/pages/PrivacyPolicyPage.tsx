import { ArrowLeft, ArrowRight, ShieldCheck, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useLang } from "@/contexts/langContext";
import { tr } from "@/lib/i18n";

export default function PrivacyPolicyPage() {
  const navigate = useNavigate();
  const { lang, dir } = useLang();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-12 px-4 sm:px-6 pt-6" dir={dir}>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors"
            aria-label={tr(lang, { en: "Back", ar: "رجوع", om: "Deebi'i", am: "ተመለስ" })}
          >
            <BackIcon size={18} />
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Golden Ahkira
            </p>
            <h1 className="text-2xl font-bold text-foreground">
              {tr(lang, {
                en: "Privacy Policy",
                ar: "سياسة الخصوصية",
                om: "Imaammata Mateenyaa",
                am: "የግላዊነት ፖሊሲ",
              })}
            </h1>
          </div>
        </div>

        <div className="card-elevated space-y-6 text-sm text-muted-foreground leading-relaxed">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-primary/5 border border-primary/20">
            <ShieldCheck className="text-primary shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-semibold text-foreground">
                Effective Date: December 3, 2026
              </p>
              <p className="text-xs mt-1">
                This Privacy Policy explains how Golden Ahkira collects, stores, and processes information when you use the Golden Ahkira web application and Android experience.
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">1. Information We Collect and Why</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-foreground">Account Information (Optional):</strong> You can use core features (Qur&apos;an reader, Azkar, Prayer Times, Qibla, Islamic Education, and offline downloads) without signing in. If you sign in with Email/Password or Google Sign-In via Firebase Authentication, we process your email address, display name, user ID (UID), and optional profile photo URL to sync your progress and identify your account.
              </li>
              <li>
                <strong className="text-foreground">Worship &amp; Learning Progress:</strong> When signed in, your Qur&apos;an reading goals, bookmarks, notes, memorization ranges, daily challenge completions, Azkar progress, prayer progress, Islamic learning progress, quiz attempts, streaks, and SAS points are stored in Cloud Firestore so your progress stays synced across devices.
              </li>
              <li>
                <strong className="text-foreground">Private Journal Entries:</strong> Journal entries you write are stored per-user in Cloud Firestore and are restricted by Firestore Security Rules so only your authenticated account can read, create, update, or delete them.
              </li>
              <li>
                <strong className="text-foreground">Community Content:</strong> Posts, comments, likes, and moderation reports you submit in the Community section are stored in Cloud Firestore and visible to authenticated users. Public community views mask author display names.
              </li>
              <li>
                <strong className="text-foreground">Feedback Submissions:</strong> Feedback you optionally send through the Feedback page is stored in Cloud Firestore to review and improve the app.
              </li>
              <li>
                <strong className="text-foreground">Location &amp; Compass Sensors (On-Device):</strong> If you grant location permission, your device GPS coordinates are used locally in your browser/app to calculate accurate prayer times and Qibla direction. Your last selected or detected coordinates are saved locally in <code className="text-xs bg-muted px-1 py-0.5 rounded">localStorage</code>; Golden Ahkira does not upload your GPS coordinates to a remote server database.
              </li>
              <li>
                <strong className="text-foreground">Analytics:</strong> In production browser sessions, Firebase Analytics records basic route and usage events to help improve app reliability and performance.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">2. Offline Storage &amp; Local Data</h2>
            <p>
              To provide 100% offline access, Golden Ahkira stores data locally on your device using:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-foreground">localStorage:</strong> Theme preference, language selection, prayer/Azan settings, cached location coordinates, and offline progress/sync queues.
              </li>
              <li>
                <strong className="text-foreground">IndexedDB:</strong> Qur&apos;an audio download metadata, offline sync queue (<code className="text-xs bg-muted px-1 py-0.5 rounded">golden-akhira-quran-db</code>), and Firestore&apos;s offline persistence cache.
              </li>
              <li>
                <strong className="text-foreground">Cache Storage (Service Worker):</strong> App shell assets, bundled Qur&apos;an text (<code className="text-xs bg-muted px-1 py-0.5 rounded">/quran-text.json</code>), Azan audio, and any Qur&apos;an recitations you explicitly download for offline listening.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">3. Notifications &amp; Permissions</h2>
            <p>
              Prayer reminders and Azan notifications are scheduled locally on your device using the browser/PWA Notification API when you enable them and grant notification permission. Golden Ahkira does not sell notification data or use third-party advertising networks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">4. Third-Party Services</h2>
            <p>Golden Ahkira relies on the following third-party infrastructure strictly to deliver app functionality:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-foreground">Google Firebase</strong> (Authentication, Cloud Firestore, Firebase Analytics)</li>
              <li><strong className="text-foreground">Islamic Network CDN</strong> (<code className="text-xs bg-muted px-1 py-0.5 rounded">cdn.islamic.network</code>) for Qur&apos;an audio recitation streaming and downloads</li>
              <li><strong className="text-foreground">Internet Archive</strong> (<code className="text-xs bg-muted px-1 py-0.5 rounded">archive.org</code>) for optional external Azan audio streams</li>
              <li><strong className="text-foreground">Google Fonts</strong> for Arabic and UI typography</li>
              <li><strong className="text-foreground">External Source Links</strong> (<code className="text-xs bg-muted px-1 py-0.5 rounded">quran.com</code>, <code className="text-xs bg-muted px-1 py-0.5 rounded">sunnah.com</code>) when you choose to open educational references in your browser</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">5. Data Retention &amp; Account Deletion</h2>
            <p>
              Your cloud data is retained only while your account remains active. Once the account deletion backend is deployed and configured, authenticated users can permanently delete their Golden Ahkira account and associated cloud records (including profile, referrals, community posts, comments, likes, journal entries, and worship/learning progress) from the{" "}
              <Link to="/delete-account" className="text-primary font-semibold underline">
                Account Deletion page
              </Link>{" "}
              (also linked from Profile). Deletion requires recent re-authentication and server-side Firebase Admin verification before removing the authentication account and local device caches. Clearing your browser or app storage also removes all locally cached offline data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground">6. Your Rights &amp; Contact</h2>
            <p>
              You may view or update your display name in your Profile, manage permissions in your device/browser settings, or permanently delete your account. For privacy questions or support, please use the{" "}
              <Link to="/feedback" className="text-primary font-semibold underline">
                in-app Feedback page
              </Link>{" "}
              or contact the developer at{" "}
              <a href="mailto:usamaawol0@gmail.com" className="text-primary font-semibold underline">
                usamaawol0@gmail.com
              </a>.
            </p>
          </section>

          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/delete-account"
              className="inline-flex items-center gap-2 text-xs font-semibold text-destructive hover:underline"
            >
              <Trash2 size={14} />
              Delete Account &amp; Data
            </Link>
            <Link
              to="/"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Return to Golden Ahkira
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
