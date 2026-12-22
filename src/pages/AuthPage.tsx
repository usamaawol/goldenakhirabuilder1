import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/authContext";
import { mapEmailAuthError } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/langContext";
import { tr } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useLocation, useNavigate } from "react-router-dom";
import { getPendingReferralCode, savePendingReferralCode } from "@/lib/referralService";

export default function AuthPage() {
  const { t, lang, dir } = useLang();
  const { user, signInWithEmail, signUpWithEmail, loginWithGoogle, googleAuthLoading, authError, clearAuthError } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingRef, setPendingRef] = useState<string | null>(() => getPendingReferralCode());

  useEffect(() => {
    const rawRef = new URLSearchParams(location.search).get("ref");
    if (rawRef) {
      const saved = savePendingReferralCode(rawRef);
      if (saved) setPendingRef(saved);
    }
  }, [location.search]);

  useEffect(() => {
    if (user) {
      navigate("/", { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (authError) {
      toast.error(authError);
    }
  }, [authError]);

  const handleGoogleSignIn = async () => {
    if (loading || googleAuthLoading) return;
    clearAuthError?.();
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch {
      // AuthContext stores the mapped error in authError, which triggers a single toast above
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || googleAuthLoading) return;
    clearAuthError?.();
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      toast.error(tr(lang, { en: "Please enter a valid email address", ar: "يرجى إدخال بريد إلكتروني صحيح", om: "Maaloo imeelii sirrii galchaa", am: "እባክዎ ትክክለኛ ኢሜይል ያስገቡ" }));
      return;
    }
    if (!isLogin && !trimmedName) {
      toast.error(tr(lang, { en: "Please enter your full name", ar: "يرجى إدخال اسمك الكامل", om: "Maaloo maqaa guutuu keessan galchaa", am: "እባክዎ ሙሉ ስምዎን ያስገቡ" }));
      return;
    }
    if (password.length < 6) {
      toast.error(tr(lang, { en: "Password must be at least 6 characters", ar: "يجب أن تكون كلمة المرور 6 أحرف على الأقل", om: "Jecha icciitii yoo xiqqaate qubee 6 ta'uu qaba", am: "የይለፍ ቃል ቢያንስ 6 ቁምፊዎች መሆን አለበት" }));
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmail(trimmedEmail, password);
        toast.success(tr(lang, { en: "Welcome back!", ar: "مرحباً بعودتك!", om: "Baga nagaan deebitan!", am: "እንኳን ደህና ተመለሱ!" }));
      } else {
        await signUpWithEmail(trimmedEmail, password, trimmedName);
        toast.success(tr(lang, { en: "Account created successfully!", ar: "تم إنشاء الحساب بنجاح!", om: "Herregni milkaa'inaan banameera!", am: "መለያው በተሳካ ሁኔታ ተፈጥሯል!" }));
      }
      navigate("/");
    } catch (error: unknown) {
      toast.error(mapEmailAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col p-6 pb-28 md:pb-10" dir={dir}>
      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full space-y-8">
        {/* Logo Section */}
        <div className="text-center space-y-3">
          <img
            src="/logo.jpg"
            alt="Golden Ahkira"
            className="w-24 h-24 mx-auto rounded-2xl border-2 border-gold-premium/50 shadow-lg object-cover"
          />
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold tracking-tighter text-primary font-cairo"
          >
            Golden Ahkira
          </motion.h1>
          <p className="text-muted-foreground text-sm">
            {isLogin
              ? tr(lang, { en: "Welcome back, please sign in to your account", ar: "مرحباً بعودتك، يرجى تسجيل الدخول إلى حسابك", om: "Baga nagaan deebitan, herrega keessaniin seenaa", am: "እንኳን ደህና ተመለሱ፣ እባክዎ ወደ መለያዎ ይግቡ" })
              : tr(lang, { en: "Create your Golden Ahkira account", ar: "أنشئ حسابك في Golden Ahkira", om: "Herrega Golden Ahkira banadhaa", am: "የGolden Ahkira መለያዎን ይፍጠሩ" })}
          </p>
        </div>

        {/* Referral Attribution Banner */}
        {pendingRef && (
          <div
            data-testid="referral-attribution-banner"
            className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-center text-xs text-foreground"
          >
            {tr(lang, {
              en: `You were invited with referral code ${pendingRef}. Complete sign-up to connect your referral.`,
              ar: `تمت دعوتك برمز الإحالة ${pendingRef}. أكمل إنشاء الحساب لربط إحالتك.`,
              om: `Koodii afeerraa ${pendingRef} tiin afeermamteerta. Galmee xumuri.`,
              am: `በግብዣ ኮድ ${pendingRef} ተጋብዘዋል። ምዝገባውን ያጠናቅቁ።`,
            })}
          </div>
        )}

        {/* Form Section */}
        <form onSubmit={handleSubmit} className="space-y-4 card-elevated p-6 sm:p-8">
          {!isLogin && (
            <div className="space-y-2">
              <Input
                placeholder={tr(lang, { en: "Full Name", ar: "الاسم الكامل", om: "Maqaa Guutuu", am: "ሙሉ ስም" })}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-secondary/50 border-border h-12 rounded-2xl px-4 focus-visible:ring-primary"
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <Input
              type="email"
              placeholder={tr(lang, { en: "Your Email", ar: "البريد الإلكتروني", om: "Imeelii Keessan", am: "ኢሜይልዎ" })}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-secondary/50 border-border h-12 rounded-2xl px-4 focus-visible:ring-primary"
              required
            />
          </div>
          <div className="space-y-2">
            <Input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-secondary/50 border-border h-12 rounded-2xl px-4 focus-visible:ring-primary"
              required
            />
          </div>

          <div className="pt-2 text-center">
             <p className="text-xs text-muted-foreground">
               {isLogin
                 ? tr(lang, { en: "Don't have an account?", ar: "ليس لديك حساب؟", om: "Herrega hin qabduu?", am: "መለያ የለዎትም?" })
                 : tr(lang, { en: "Already have an account?", ar: "لديك حساب بالفعل؟", om: "Duraan herrega qabduu?", am: "ቀድሞውኑ መለያ አለዎት?" })} {" "}
               <button 
                 type="button" 
                 onClick={() => setIsLogin(!isLogin)}
                 className="text-primary font-bold hover:underline"
               >
                 {isLogin
                   ? tr(lang, { en: "Sign Up", ar: "إنشاء حساب", om: "Galmaa'i", am: "ተመዝገብ" })
                   : tr(lang, { en: "Sign In", ar: "تسجيل الدخول", om: "Seeni", am: "ግባ" })}
               </button>
             </p>
          </div>

          <Button 
            disabled={loading}
            className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-bold text-base shadow-lg shadow-primary/20 active:scale-95 transition-all"
          >
            {loading
              ? tr(lang, { en: "Please wait...", ar: "يرجى الانتظار...", om: "Maaloo eegaa...", am: "እባክዎ ይጠብቁ..." })
              : (isLogin
                ? tr(lang, { en: "Sign In", ar: "تسجيل الدخول", om: "Seeni", am: "ግባ" })
                : tr(lang, { en: "Create Account", ar: "إنشاء حساب", om: "Herrega Uumi", am: "መለያ ፍጠር" }))}
          </Button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-card px-2 text-muted-foreground font-bold tracking-widest">
                {tr(lang, { en: "Or continue with", ar: "أو المتابعة عبر", om: "Yookiin kanaan itti fufi", am: "ወይም በዚህ ይቀጥሉ" })}
              </span>
            </div>
          </div>

          {/* Google Login */}
          <Button
            type="button"
            variant="outline"
            disabled={loading || Boolean(googleAuthLoading)}
            onClick={() => void handleGoogleSignIn()}
            data-testid="google-signin-button"
            className="w-full h-12 rounded-2xl border-border bg-secondary/40 hover:bg-secondary flex items-center justify-center gap-3 font-semibold"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            {(loading || googleAuthLoading)
              ? tr(lang, { en: "Connecting to Google...", ar: "جاري الاتصال بجوجل...", om: "Google waliin walqunnamsiisaa...", am: "ከGoogle ጋር በመገናኘት ላይ..." })
              : (t.signInWithGoogle || "Sign in with Google")}
          </Button>
          {authError && (
            <p role="alert" className="text-xs text-destructive text-center">
              {authError}
            </p>
          )}

          <button
            type="button"
            onClick={() => navigate("/")}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 pt-1"
          >
            {tr(lang, {
              en: "Continue without signing in",
              ar: "المتابعة بدون تسجيل الدخول",
              om: "Oso hin seenin itti fufi",
              am: "ሳይገቡ ይቀጥሉ",
            })}
          </button>
        </form>
      </div>
    </div>
  );
}
