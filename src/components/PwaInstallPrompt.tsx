import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { tr } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_STORAGE_KEY = "golden-akhira-install-dismissed-at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(display-mode: standalone)").matches) return true;
  return Boolean((window.navigator as { standalone?: boolean }).standalone);
}

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

function isRecentlyDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export default function PwaInstallPrompt() {
  const { lang, dir } = useLang();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandaloneMode() || isRecentlyDismissed()) return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowIosGuide(false);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIosGuide(false);
      setVisible(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    if (isIosSafari()) {
      setShowIosGuide(true);
      setVisible(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!visible || (!deferredPrompt && !showIosGuide)) {
    return null;
  }

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setVisible(false);
      } else {
        handleDismiss();
      }
    } catch {
      setVisible(false);
    } finally {
      setDeferredPrompt(null);
    }
  };

  return (
    <div
      dir={dir}
      role="dialog"
      aria-label={tr(lang, {
        en: "Install Golden Ahkira",
        ar: "تثبيت Golden Ahkira",
        om: "Golden Ahkira Fe'adhu",
        am: "Golden Ahkiraን ይጫኑ",
      })}
      className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-40 rounded-3xl bg-card border border-gold-premium/40 shadow-2xl p-4 animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="flex items-start gap-3">
        <img
          src="/icon-192.png"
          alt="Golden Ahkira"
          className="w-12 h-12 rounded-2xl border border-gold-premium/30 shrink-0 object-cover"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-foreground">
              {tr(lang, {
                en: "Install Golden Ahkira",
                ar: "تثبيت تطبيق Golden Ahkira",
                om: "Appii Golden Ahkira Fe'adhu",
                am: "የGolden Ahkira መተግበሪያን ይጫኑ",
              })}
            </h3>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={tr(lang, { en: "Close", ar: "إغلاق", om: "Cufi", am: "ዝጋ" })}
              className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X size={15} />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            {showIosGuide
              ? tr(lang, {
                  en: "Tap the Share button in Safari, then choose \"Add to Home Screen\" for quick offline access.",
                  ar: "اضغط على زر المشاركة في سفاري ثم اختر «إضافة إلى الشاشة الرئيسية» للوصول السريع دون إنترنت.",
                  om: "Safari keessatti Share tuqii \"Add to Home Screen\" filadhu.",
                  am: "በSafari ውስጥ Shareን ይንኩ እና \"Add to Home Screen\" ይምረጡ።",
                })
              : tr(lang, {
                  en: "Install the app on your device for faster launch and full offline access.",
                  ar: "ثبّت التطبيق على جهازك لفتح أسرع والوصول الكامل دون إنترنت.",
                  om: "Ariitiin banuu fi intarneeta malee fayyadamuuf bilbila keerratti fe'adhu.",
                  am: "ለፈጣን አጠቃቀም እና ያለ ኢንተርኔት ለመጠቀም መተግበሪያውን ይጫኑ።",
                })}
          </p>

          <div className="flex items-center gap-2 mt-3">
            {!showIosGuide ? (
              <Button
                type="button"
                size="sm"
                onClick={() => void handleInstall()}
                className="rounded-xl gap-1.5 gold-gradient-bg text-primary-foreground font-semibold"
              >
                <Download size={14} />
                {tr(lang, {
                  en: "Install App",
                  ar: "تثبيت",
                  om: "Fe'adhu",
                  am: "ጫን",
                })}
              </Button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Share size={14} />
                {tr(lang, {
                  en: "Share → Add to Home Screen",
                  ar: "مشاركة ← إضافة إلى الشاشة الرئيسية",
                  om: "Share → Add to Home Screen",
                  am: "Share → Add to Home Screen",
                })}
              </span>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleDismiss}
              className="rounded-xl text-xs text-muted-foreground"
            >
              {tr(lang, {
                en: "Not now",
                ar: "ليس الآن",
                om: "Amma miti",
                am: "አሁን አይደለም",
              })}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
