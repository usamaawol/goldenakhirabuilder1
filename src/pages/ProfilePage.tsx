import { motion } from "framer-motion";
import {
  User, LogOut, Share2, Copy, Check, Globe, ChevronRight, Edit2, X,
  Bell, Compass, ShieldCheck, Moon, Sun, Info, Trash2,
} from "lucide-react";
import { triggerAppTour } from "@/lib/onboarding";
import { openPrivacyPolicyOutsideApp } from "@/lib/androidBridge";
import {
  buildPlayStoreReferralUrl,
  buildReferralInviteUrl,
} from "@/lib/referralService";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { useTheme } from "@/contexts/ThemeContext";
import { tr } from "@/lib/i18n";
import { useDerivedSas } from "@/hooks/useDerivedSas";
import SasSummaryCard from "@/components/SasSummaryCard";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isAdminUserData } from "@/lib/adminAuthorization";
import { toast } from "sonner";

export default function ProfilePage() {
  const { user, userData, loginWithGoogle, logout, loading } = useAuth();
  const { t, lang, setLang } = useLang();
  const { theme, toggleTheme } = useTheme();
  const {
    summary, rankInfo, loading: sasLoading, error: sasError, reload: reloadSas,
  } = useDerivedSas(user?.uid, userData?.referralCode);
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState("");
  const navigate = useNavigate();

  const handleCopyReferral = () => {
    if (!user || !userData?.referralCode) {
      toast.info(tr(lang, {
        en: "Please sign in to get and share your personal invite link.",
        ar: "سجّل الدخول للحصول على رابط الدعوة الخاص بك ومشاركته",
        om: "Liinkii afeerraa kee argachuu fi qooduuf seeni.",
        am: "የግል ግብዣ አገናኝዎን ለማግኘትና ለማጋራት ይግቡ።",
      }));
      return;
    }
    const link = buildPlayStoreReferralUrl(userData.referralCode);
    navigator.clipboard?.writeText(link);
    setCopied(true);
    toast.success(tr(lang, {
      en: "Referral link copied!",
      ar: "تم نسخ رابط الإحالة!",
      om: "Liinkii afeerraa waraabameera!",
      am: "የግብዣ አገናኙ ተቀድቷል!",
    }));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = () => {
    if (!user || !userData?.referralCode) return;
    navigator.clipboard?.writeText(userData.referralCode);
    setCopiedCode(true);
    toast.success(tr(lang, {
      en: "Referral code copied!",
      ar: "تم نسخ رمز الإحالة!",
      om: "Koodiin afeerraa waraabameera!",
      am: "የግብዣ ኮዱ ተቀድቷል!",
    }));
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleShare = () => {
    if (!user || !userData?.referralCode) {
      toast.info(tr(lang, {
        en: "Please sign in to share your personal invite link.",
        ar: "يرجى تسجيل الدخول لمشاركة رابط الدعوة الخاص بك",
        om: "Liinkii afeerraa kee qooduuf seeni.",
        am: "የግል ግብዣ አገናኝዎን ለማጋራት ይግቡ።",
      }));
      if (!user) navigate("/auth");
      return;
    }
    const inviteLink = buildReferralInviteUrl(userData.referralCode);
    const playStoreLink = buildPlayStoreReferralUrl(userData.referralCode);
    if (navigator.share) {
      navigator.share({
        title: "Golden Ahkira",
        text: `${t.sasForFriend}\n\nInstall on Google Play: ${playStoreLink}\nWeb link (code ${userData.referralCode}): ${inviteLink}`,
        url: playStoreLink,
      }).catch(() => {});
    } else {
      handleCopyReferral();
    }
  };

  const handleEditName = () => {
    setNewName(userData?.name || "");
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    if (!user || !newName.trim()) return;
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, { name: newName.trim() });
      toast.success(tr(lang, {
        en: "Name updated successfully!",
        ar: "تم تحديث الاسم بنجاح!",
        om: "Maqaan milkaa'inaan haaromfameera!",
        am: "ስም በተሳካ ሁኔታ ተሻሽሏል!",
      }));
      setIsEditingName(false);
      window.location.reload();
    } catch (error) {
      toast.error(tr(lang, {
        en: "Failed to update name",
        ar: "تعذر تحديث الاسم",
        om: "Maqaa haaromsuun hin danda'amne",
        am: "ስም ማሻሻል አልተቻለም",
      }));
      console.error(error);
    }
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setNewName("");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto flex flex-col items-center justify-center bg-background">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center w-full space-y-6">
          <div>
            <div className="w-20 h-20 rounded-full gold-gradient-bg flex items-center justify-center mx-auto mb-4 gold-glow-strong">
              <User size={36} className="text-primary-foreground" />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-2">{t.welcomeTo}</h2>
            <p className="text-sm text-muted-foreground mb-6">{t.signInToTrack}</p>
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/auth")}
                data-testid="profile-email-signin-btn"
                className="w-full max-w-xs px-8 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm active:scale-95 transition-transform shadow-md"
              >
                {tr(lang, {
                  en: "Sign In with Email & Password",
                  ar: "تسجيل الدخول بالبريد وكلمة المرور",
                  om: "Imeelii fi Jecha Icciitiitiin Seeni",
                  am: "በኢሜይል እና የይለፍ ቃል ይግቡ",
                })}
              </button>
              <button
                type="button"
                onClick={loginWithGoogle}
                data-testid="profile-google-signin-btn"
                className="w-full max-w-xs px-8 py-3 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm active:scale-95 transition-transform gold-glow flex items-center justify-center gap-2"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                {t.signInWithGoogle}
              </button>
            </div>
          </div>

          <div className="card-elevated text-left">
            <div className="flex justify-center mb-3">
              <div className="w-12 h-12 rounded-xl gold-gradient-bg flex items-center justify-center">
                <Share2 size={22} className="text-primary-foreground" />
              </div>
            </div>
            <h3 className="text-base font-bold text-foreground text-center mb-1">{t.inviteFriends}</h3>
            <p className="text-xs text-primary text-center mb-3">🎁 {t.sasForFriend}</p>
            <button
              onClick={handleShare}
              className="w-full py-3 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
            >
              <Share2 size={16} />
              {t.shareInviteLink}
            </button>
          </div>

          <div className="pt-2">
            <a
              href="https://goldenakhirabuilder1.vercel.app/privacy-policypolicy"
              onClick={(event) => {
                if (openPrivacyPolicyOutsideApp()) event.preventDefault();
              }}
              className="text-xs text-primary hover:underline"
            >
              Privacy Policy
            </a>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto bg-background">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Avatar */}
        <div className="flex flex-col items-center mb-4">
          {user.photoURL ? (
            <img src={user.photoURL} alt="avatar" className="w-20 h-20 rounded-full border-2 border-primary/50 mb-2" />
          ) : (
            <div className="w-20 h-20 rounded-full gold-gradient-bg flex items-center justify-center text-2xl font-bold text-primary-foreground mb-2">
              {userData?.name?.charAt(0) || "U"}
            </div>
          )}

          {isEditingName ? (
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="px-3 py-1 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={tr(lang, { en: "Enter name", ar: "أدخل الاسم", om: "Maqaa galchi", am: "ስም ያስገቡ" })}
                autoFocus
              />
              <button onClick={handleSaveName} className="p-1.5 rounded-lg bg-primary text-primary-foreground">
                <Check size={16} />
              </button>
              <button onClick={handleCancelEdit} className="p-1.5 rounded-lg bg-secondary text-foreground">
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-1">
              <p className="text-lg font-bold text-foreground">{userData?.name}</p>
              <button onClick={handleEditName} className="p-1 rounded-lg hover:bg-secondary transition-colors">
                <Edit2 size={14} className="text-muted-foreground" />
              </button>
            </div>
          )}

          <p className="text-xs text-muted-foreground">{userData?.email}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <div className="px-5 py-2 rounded-full gold-gradient-bg gold-glow">
              <span className="text-sm font-bold text-primary-foreground">
                {t.sasDerivedLabel}: {summary?.points ?? 0} ⭐
              </span>
            </div>
            {rankInfo && (
              <div className="px-4 py-2 rounded-full bg-secondary border border-border">
                <span className="text-xs font-bold text-foreground">
                  🏆 {tr(lang, {
                    en: `Your rank is : ${rankInfo.rank}`,
                    ar: `ترتيبك هو : ${rankInfo.rank}`,
                    om: `Sadarkaan kee : ${rankInfo.rank}`,
                    am: `ደረጃዎ : ${rankInfo.rank}`,
                  })}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Derived SAS summary */}
        <div className="mb-4">
          <h3 className="text-sm font-bold text-foreground text-right mb-2 flex items-center justify-end gap-1">
            {t.statistics} 🏆
          </h3>
          <SasSummaryCard
            summary={summary}
            userId={user?.uid}
            loading={sasLoading}
            error={sasError}
            compact
            onRetry={() => void reloadSas()}
          />
        </div>

        {/* Invite Card */}
        <div className="card-elevated mb-4">
          <div className="flex justify-center mb-3">
            <div className="w-14 h-14 rounded-xl gold-gradient-bg flex items-center justify-center">
              <Share2 size={24} className="text-primary-foreground" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-foreground text-center mb-1">{t.inviteFriends}</h3>
          <p className="text-xs text-muted-foreground text-center mb-1">{t.shareInviteLink}</p>
          <p className="text-xs text-primary text-center mb-3">🎁 {t.sasForFriend}</p>

          <div className="bg-secondary/50 rounded-xl p-3 mb-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] text-muted-foreground">{t.referralCode}</p>
                <p className="text-sm font-bold text-foreground font-mono tracking-wider" data-testid="user-referral-code">
                  {userData?.referralCode || "------"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                data-testid="copy-referral-code-btn"
                className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-medium text-foreground hover:bg-secondary transition-colors flex items-center gap-1.5"
              >
                {copiedCode ? <Check size={14} className="text-primary" /> : <Copy size={14} />}
                {copiedCode ? tr(lang, { en: "Copied", ar: "تم النسخ", om: "Waraabame", am: "ተቀድቷል" }) : tr(lang, { en: "Copy Code", ar: "نسخ الرمز", om: "Koodii Waraabi", am: "ኮድ ቅዳ" })}
              </button>
            </div>
            <div className="border-t border-border/60 pt-2">
              <p className="text-[10px] text-muted-foreground mb-1">{t.yourInviteLink}</p>
              <p className="text-xs text-foreground font-mono break-all" data-testid="user-referral-link">
                {userData?.referralCode ? buildPlayStoreReferralUrl(userData.referralCode) : `${buildPlayStoreReferralUrl("")}&referrer=ref%3D------`}
              </p>
            </div>
            <div className="border-t border-border/60 pt-2 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {tr(lang, {
                  en: "Friends referred",
                  ar: "الأصدقاء المدعوون",
                  om: "Hiriyoota afeerman",
                  am: "የተጋበዙ ጓደኞች",
                })}: <strong className="text-foreground">{summary?.invitedCount ?? 0}</strong>
              </span>
              <span className="font-semibold text-primary">
                +{(summary?.invitedCount ?? 0) * 100} SAS
              </span>
            </div>
            {userData?.referredBy && (
              <p className="text-[11px] text-primary font-medium pt-1" data-testid="joined-via-referral-badge">
                {tr(lang, {
                  en: `Joined via referral code: ${userData.referredBy}`,
                  ar: `انضممت عبر رمز الإحالة: ${userData.referredBy}`,
                  om: `Koodii afeerraa ${userData.referredBy} tiin makamteerta`,
                  am: `በግብዣ ኮድ ${userData.referredBy} ተቀላቅለዋል`,
                })}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopyReferral}
              data-testid="copy-referral-link-btn"
              className="flex-1 py-3 rounded-xl bg-secondary text-foreground font-semibold text-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2 border border-border"
            >
              {copied ? <Check size={16} className="text-primary" /> : <Copy size={16} />}
              {copied ? tr(lang, { en: "Copied!", ar: "تم النسخ!", om: "Waraabameera!", am: "ተቀድቷል!" }) : tr(lang, { en: "Copy Link", ar: "نسخ الرابط", om: "Liinkii Waraabi", am: "አገናኝ ቅዳ" })}
            </button>
            <button
              type="button"
              onClick={handleShare}
              data-testid="share-referral-link-btn"
              className="flex-1 py-3 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
            >
              <Share2 size={16} />
              {t.shareInviteLink}
            </button>
          </div>
        </div>

        {/* Settings */}
        <div className="card-elevated mb-4 space-y-0 divide-y divide-border">
          {/* Language */}
          <div className="py-3">
            <div className="flex items-center gap-3 mb-2">
              <Globe size={18} className="text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{t.language}</p>
                <p className="text-[10px] text-muted-foreground">{t.chooseLanguage}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {(
                [
                  { code: "en", label: "English" },
                  { code: "ar", label: "العربية" },
                  { code: "om", label: "Afan Oromo" },
                  { code: "am", label: "አማርኛ" },
                ] as const
              ).map(({ code, label }) => (
                <button
                  key={code}
                  onClick={() => setLang(code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    lang === code
                      ? "gold-gradient-bg text-primary-foreground shadow-sm"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Dark / Light mode toggle */}
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              {theme === "dark" ? (
                <Moon size={18} className="text-primary" />
              ) : (
                <Sun size={18} className="text-primary" />
              )}
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {theme === "dark" ? "Dark Mode" : "Light Mode"}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                </p>
              </div>
            </div>
            {/* Toggle switch */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className={`relative w-12 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background ${
                theme === "dark" ? "bg-primary" : "bg-secondary border border-border"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-background shadow-sm transition-transform ${
                  theme === "dark" ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Notifications */}
          <button
            type="button"
            onClick={() => navigate("/notifications")}
            data-testid="profile-notifications-link"
            className="w-full flex items-center justify-between gap-3 py-3 text-left"
          >
            <div className="flex items-center gap-3">
              <Bell size={18} className="text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{t.notifications}</p>
                <p className="text-[10px] text-muted-foreground">{t.notificationSettingsHelp}</p>
              </div>
            </div>
            <ChevronRight size={16} className={`text-muted-foreground ${lang === "ar" ? "rotate-180" : ""}`} />
          </button>

          {/* Restart Guided Tour */}
          <button
            type="button"
            onClick={triggerAppTour}
            data-testid="restart-guided-tour-btn"
            className="w-full flex items-center justify-between gap-3 py-3 text-left"
          >
            <div className="flex items-center gap-3">
              <Compass size={18} className="text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {tr(lang, {
                    en: "Guided App Tour",
                    ar: "جولة التطبيق التفاعلية",
                    om: "Daawwannaa Appii",
                    am: "የመተግበሪያ ጉብኝት",
                  })}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {tr(lang, {
                    en: "Replay the 12-step walkthrough of Golden Ahkira",
                    ar: "أعد تشغيل الجولة التعريفية المكونة من 12 خطوة",
                    om: "Daawwannaa tarkaanfii 12 irra deebi'i",
                    am: "የ12-ደረጃ የመተግበሪያ ጉብኝቱን እንደገና ይጀምሩ",
                  })}
                </p>
              </div>
            </div>
            <ChevronRight size={16} className={`text-muted-foreground ${lang === "ar" ? "rotate-180" : ""}`} />
          </button>

          {isAdminUserData(userData) && (
            <button
              type="button"
              onClick={() => navigate("/admin")}
              data-testid="profile-admin-link"
              className="w-full flex items-center justify-between gap-3 py-3 text-left"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-primary" />
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.adminDashboard}</p>
                  <p className="text-[10px] text-muted-foreground">{t.adminTrustedRoleNotice}</p>
                </div>
              </div>
              <ChevronRight size={16} className={`text-muted-foreground ${lang === "ar" ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>

        {/* About section */}
        <div className="card-elevated mb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl gold-gradient-bg flex items-center justify-center shrink-0">
              <Info size={16} className="text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">About Golden Ahkira</p>
              <p className="text-[10px] text-muted-foreground">App information</p>
            </div>
          </div>
          <div className="space-y-2 text-[11px] text-muted-foreground leading-relaxed">
            <p>
              <span className="font-semibold text-foreground">Golden Ahkira</span> is a comprehensive Islamic companion
              app designed to help Muslims strengthen their daily worship and build their Akhirah, one day at a time.
            </p>
            <p>
              Features include Quran reading with audio recitation, prayer times, Qibla compass, Azkar, daily challenges,
              Islamic learning tracks, a personal journal, and community connection.
            </p>
            <div className="pt-2 border-t border-border flex justify-between">
              <span className="text-muted-foreground">Version</span>
              <span className="text-foreground font-medium">1.1.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Platform</span>
              <span className="text-foreground font-medium">Web PWA</span>
            </div>
          </div>
        </div>

        {/* Privacy & Account Controls */}
        <div className="card-elevated mb-4 space-y-2">
          <a
            href="https://goldenakhirabuilder1.vercel.app/privacy-policypolicy"
            onClick={(event) => {
              if (openPrivacyPolicyOutsideApp()) event.preventDefault();
            }}
            className="w-full flex items-center justify-between py-2 text-sm text-foreground hover:text-primary transition-colors text-left"
          >
            <span className="flex items-center gap-2.5 font-medium">
              <ShieldCheck size={16} className="text-primary" />
              Privacy Policy
            </span>
            <ChevronRight size={16} className="text-muted-foreground" />
          </a>
          <div className="border-t border-border" />
          <Link
            to="/delete-account"
            className="w-full flex items-center justify-between py-2 text-sm text-destructive hover:underline"
          >
            <span className="flex items-center gap-2.5 font-medium">
              <Trash2 size={16} />
              Delete Account &amp; Data
            </span>
            <ChevronRight size={16} />
          </Link>
        </div>

        {/* Sign Out */}
        <button
          onClick={logout}
          className="w-full card-elevated border-destructive/30 flex items-center justify-center gap-2 text-destructive py-3 hover:bg-destructive/5 transition-colors"
        >
          <LogOut size={16} />
          <span className="text-sm font-medium">{t.signOut}</span>
        </button>

        <p className="text-center text-xs text-muted-foreground mt-4">
          GOLDEN AHKIRA 🌙 – Building Akhirah, One Day at a Time
        </p>
      </motion.div>
    </div>
  );
}
