import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import AuthGate from "@/components/AuthGate";
import BottomNav from "@/components/BottomNav";
import { lazy, Suspense } from "react";

// Lazy load pages for better performance
const Index = lazy(() => import("./pages/Index"));
const QuranReaderPage = lazy(() => import("./pages/QuranReaderPage"));
const QuranChallengePage = lazy(() => import("./pages/QuranChallengePage"));
const AzkarPage = lazy(() => import("./pages/AzkarPage"));
const LeaderboardPage = lazy(() => import("./pages/LeaderboardPage"));
const CommunityPage = lazy(() => import("./pages/CommunityPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/quran" element={<AuthGate><QuranReaderPage /></AuthGate>} />
                <Route path="/quran-challenge" element={<AuthGate><QuranChallengePage /></AuthGate>} />
                <Route path="/azkar" element={<AuthGate><AzkarPage /></AuthGate>} />
                <Route path="/leaderboard" element={<AuthGate><LeaderboardPage /></AuthGate>} />
                <Route path="/community" element={<AuthGate><CommunityPage /></AuthGate>} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            <BottomNav />
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

