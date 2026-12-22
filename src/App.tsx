import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { useAuth } from "@/contexts/authContext";
import { syncPendingSasActivities } from "@/lib/sasService";
import { initializeAndroidSyncBridge } from "@/lib/androidBridge";
import {
  buildPlayStoreReferralUrl,
  consumeReferralRewardDelta,
  normalizeReferralCode,
  REFERRAL_REWARD_SAS,
  savePendingReferralCode,
} from "@/lib/referralService";
import { toast } from "sonner";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { AzanProvider } from "@/contexts/AzanContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import AdminGate from "@/components/AdminGate";
import AdminLayout from "@/components/AdminLayout";
import AzanPlayerBanner from "@/components/AzanPlayerBanner";
import OnboardingTour from "@/components/OnboardingTour";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import BottomNav from "@/components/BottomNav";
import DesktopSidebar from "@/components/DesktopSidebar";
import RouteAnalyticsTracker from "@/components/RouteAnalyticsTracker";
import { lazy, Suspense, useEffect } from "react";

import Index from "./pages/Index";
// Lazy load secondary pages for better performance
const AuthPage = lazy(() => import("./pages/AuthPage"));
const QuranReaderPage = lazy(() => import("./pages/QuranReaderPage"));
const QuranChallengePage = lazy(() => import("./pages/QuranChallengePage"));
const AzkarPage = lazy(() => import("./pages/AzkarPage"));
const CommunityPage = lazy(() => import("./pages/CommunityPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const QiblaPage = lazy(() => import("./pages/QiblaPage"));
const PrayerTimesPage = lazy(() => import("./pages/PrayerTimesPage"));
const HijriCalendarPage = lazy(() => import("./pages/HijriCalendarPage"));
const DuaTasbihPage = lazy(() => import("./pages/DuaTasbihPage"));
const FivePillarsPage = lazy(() => import("./pages/FivePillarsPage"));
const IslamicLearningPage = lazy(() => import("./pages/IslamicLearningPage"));
const IslamicQuizPage = lazy(() => import("./pages/IslamicQuizPage"));
const LearningProgressPage = lazy(() => import("./pages/LearningProgressPage"));
const JournalPage = lazy(() => import("./pages/JournalPage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const FeedbackPage = lazy(() => import("./pages/FeedbackPage"));
const EducationPage = lazy(() => import("./pages/EducationPage"));
const EducationDetailPage = lazy(() => import("./pages/EducationDetailPage"));
const AdminOverviewPage = lazy(() => import("./pages/admin/AdminOverviewPage"));
const AdminAnalyticsPage = lazy(() => import("./pages/admin/AdminAnalyticsPage"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const AdminFeedbackPage = lazy(() => import("./pages/admin/AdminFeedbackPage"));
const AdminContentPage = lazy(() => import("./pages/admin/AdminContentPage"));
const AdminModerationPage = lazy(() => import("./pages/admin/AdminModerationPage"));
const AdminAnnouncementsPage = lazy(() => import("./pages/admin/AdminAnnouncementsPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const DeleteAccountPage = lazy(() => import("./pages/DeleteAccountPage"));

const queryClient = new QueryClient();
initializeAndroidSyncBridge();

const PageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
    <div className="relative flex items-center justify-center">
      <div className="w-16 h-16 border-4 border-primary/25 border-t-primary rounded-full animate-spin" />
      <img
        src="/icon-192.png"
        alt="Golden Ahkira"
        className="absolute w-10 h-10 rounded-xl object-cover"
      />
    </div>
  </div>
);

function OfflineSasSyncRunner() {
  const { user, userData } = useAuth();
  useEffect(() => {
    if (!user?.uid) return;
    const runSync = async () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        const summary = await syncPendingSasActivities(user.uid, userData?.referralCode);
        if (summary) {
          const delta = consumeReferralRewardDelta(user.uid, summary.invitedCount);
          if (delta > 0) {
            const points = delta * REFERRAL_REWARD_SAS;
            toast.success(
              delta === 1
                ? `🎉 You earned +${points} SAS! A friend joined Golden Ahkira with your referral link.`
                : `🎉 You earned +${points} SAS! ${delta} friends joined Golden Ahkira with your referral link.`,
            );
          }
        }
      }
    };
    void runSync();
    window.addEventListener("online", runSync);
    return () => window.removeEventListener("online", runSync);
  }, [user?.uid, userData?.referralCode]);
  return null;
}

function InviteRedirectRoute() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    const normalized = normalizeReferralCode(code);
    if (normalized) {
      savePendingReferralCode(normalized);
      if (typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent)) {
        window.location.replace(buildPlayStoreReferralUrl(normalized));
        return;
      }
      navigate(`/?ref=${encodeURIComponent(normalized)}`, { replace: true });
      return;
    }
    navigate("/", { replace: true });
  }, [code, navigate]);

  return <PageLoader />;
}

function AppRoutes() {
  const { pathname, search } = useLocation();
  const isAdminRoute = pathname.toLowerCase() === "/admin" || pathname.toLowerCase().startsWith("/admin/");

  useEffect(() => {
    const rawRef = new URLSearchParams(search).get("ref");
    if (rawRef) {
      savePendingReferralCode(rawRef);
    }
  }, [search]);

  return (
    <div className="flex min-h-[100dvh] bg-background">
      {!isAdminRoute && <DesktopSidebar />}
      <main className="flex-1 min-w-0 w-full relative">
        <RouteAnalyticsTracker />
        <OfflineSasSyncRunner />
        <AzanPlayerBanner />
        <OnboardingTour />
        <PwaInstallPrompt />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/invite/:code" element={<InviteRedirectRoute />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/prayer-times" element={<PrayerTimesPage />} />
            <Route path="/hijri-calendar" element={<HijriCalendarPage />} />
            <Route path="/dua-tasbih" element={<DuaTasbihPage />} />
            <Route path="/five-pillars" element={<FivePillarsPage />} />
            <Route path="/islamic-learning" element={<IslamicLearningPage />} />
            <Route path="/islamic-quizzes" element={<IslamicQuizPage />} />
            <Route path="/learning-progress" element={<LearningProgressPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/quran" element={<QuranReaderPage />} />
            <Route path="/quran-challenge" element={<QuranChallengePage />} />
            <Route path="/daily-challenges" element={<QuranChallengePage />} />
            <Route path="/azkar" element={<AzkarPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/qibla" element={<QiblaPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />
            <Route path="/delete-account" element={<DeleteAccountPage />} />
            <Route path="/education" element={<EducationPage />} />
            <Route path="/education/:contentId" element={<EducationDetailPage />} />
            <Route
              path="/admin"
              caseSensitive
              element={<AdminGate><AdminLayout><Outlet /></AdminLayout></AdminGate>}
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="feedback" element={<AdminFeedbackPage />} />
              <Route path="content" element={<AdminContentPage />} />
              <Route path="moderation" element={<AdminModerationPage />} />
              <Route path="announcements" element={<AdminAnnouncementsPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        {!isAdminRoute && <BottomNav />}
      </main>
    </div>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <ThemeProvider>
        <LanguageProvider>
          <NotificationProvider>
            <AuthProvider>
              <AzanProvider>
                <BrowserRouter>
                  <AppRoutes />
                </BrowserRouter>
              </AzanProvider>
            </AuthProvider>
          </NotificationProvider>
        </LanguageProvider>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
