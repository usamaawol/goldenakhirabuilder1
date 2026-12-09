import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  X,
} from 'lucide-react';
import { useAzan } from '@/contexts/azanContext';
import { useLang } from '@/contexts/langContext';
import { useNotifications } from '@/contexts/notificationContext';
import { Button } from '@/components/ui/button';
import { tr } from '@/lib/i18n';
import {
  hasCompletedOnboarding,
  markOnboardingCompleted,
  START_TOUR_EVENT,
  TOUR_STEPS,
  type TourStep,
} from '@/lib/onboarding';

type Phase = 'closed' | 'permissions' | 'tour';
type LocationStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleElement(selector: string): Element | null {
  if (typeof document === 'undefined') return null;
  const matches = document.querySelectorAll(selector);
  for (const el of matches) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return el;
    }
  }
  return null;
}

function getVisibleSteps(): TourStep[] {
  if (typeof document === 'undefined') return [];
  return TOUR_STEPS.filter((step) => findVisibleElement(step.selector) !== null);
}

export default function OnboardingTour() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { lang, dir } = useLang();
  const { permission, supported: notifSupported, requestPermission } = useNotifications();
  const { unlockAudio, updateSettings } = useAzan();

  const [phase, setPhase] = useState<Phase>('closed');
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');
  const [notifJustThisTime, setNotifJustThisTime] = useState(false);
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [requestingAll, setRequestingAll] = useState(false);

  const isAr = lang === 'ar';
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  // Check initial location permission state if supported
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      return;
    }
    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          if (res.state === 'granted') setLocationStatus('granted');
          else if (res.state === 'denied') setLocationStatus('denied');
        })
        .catch(() => {});
    }
  }, []);

  // Show first-visit onboarding on any non-admin route, and prompt on PWA install
  useEffect(() => {
    if (isAdminRoute) return;
    if (!hasCompletedOnboarding()) {
      const timer = window.setTimeout(() => {
        setPhase('permissions');
      }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [pathname, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    const onAppInstalled = () => {
      setPhase('permissions');
    };
    window.addEventListener('appinstalled', onAppInstalled);
    return () => window.removeEventListener('appinstalled', onAppInstalled);
  }, [isAdminRoute]);

  // Allow replaying the tour from anywhere via custom event
  useEffect(() => {
    const onStartTour = () => {
      if (pathname !== '/') {
        navigate('/');
      }
      window.setTimeout(() => {
        const visible = getVisibleSteps();
        if (visible.length > 0) {
          setSteps(visible);
          setStepIndex(0);
          setPhase('tour');
        }
      }, 250);
    };
    window.addEventListener(START_TOUR_EVENT, onStartTour);
    return () => window.removeEventListener(START_TOUR_EVENT, onStartTour);
  }, [pathname, navigate]);

  const requestLocation = useCallback(async () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      return false;
    }
    setLocationStatus('requesting');
    return new Promise<boolean>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          setLocationStatus('granted');
          window.dispatchEvent(new Event('golden-akhira-prayer-config-changed'));
          resolve(true);
        },
        () => {
          setLocationStatus('denied');
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 10000 },
      );
    });
  }, []);

  const closeAndComplete = useCallback(() => {
    markOnboardingCompleted();
    setPhase('closed');
    setRect(null);
  }, []);

  const startTour = useCallback(() => {
    const visible = getVisibleSteps();
    if (visible.length === 0) {
      closeAndComplete();
      return;
    }
    setSteps(visible);
    setStepIndex(0);
    setPhase('tour');
  }, [closeAndComplete]);

  const enableAzanAndUnlock = useCallback(async () => {
    updateSettings?.((prev) => ({
      ...prev,
      azanEnabled: true,
      notificationsEnabled: true,
    }));
    await unlockAudio();
  }, [unlockAudio, updateSettings]);

  const handleAllowAndStartTour = async () => {
    setRequestingAll(true);
    try {
      if (locationStatus !== 'granted' && locationStatus !== 'denied' && locationStatus !== 'unsupported') {
        await requestLocation();
      }
      if (notifSupported && permission === 'default' && !notifJustThisTime) {
        await requestPermission();
      }
      await enableAzanAndUnlock();
    } finally {
      setRequestingAll(false);
      if (pathname !== '/') {
        navigate('/');
        window.setTimeout(startTour, 250);
      } else {
        startTour();
      }
    }
  };

  // Measure and scroll to current spotlight target
  const currentStep = steps[stepIndex];

  const updateSpotlightRect = useCallback(() => {
    if (phase !== 'tour' || !currentStep) return;
    const el = findVisibleElement(currentStep.selector);
    if (!el) return;
    const box = el.getBoundingClientRect();
    const pad = currentStep.padding ?? 6;
    setRect({
      top: Math.max(4, box.top - pad),
      left: Math.max(4, box.left - pad),
      width: box.width + pad * 2,
      height: box.height + pad * 2,
    });
  }, [phase, currentStep]);

  useEffect(() => {
    if (phase !== 'tour' || !currentStep) return;
    const el = findVisibleElement(currentStep.selector);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }
    const t1 = window.setTimeout(updateSpotlightRect, 120);
    const t2 = window.setTimeout(updateSpotlightRect, 420);
    window.addEventListener('resize', updateSpotlightRect);
    window.addEventListener('scroll', updateSpotlightRect, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', updateSpotlightRect);
      window.removeEventListener('scroll', updateSpotlightRect, true);
    };
  }, [phase, currentStep, updateSpotlightRect]);

  const tooltipStyle = useMemo<React.CSSProperties>(() => {
    if (!rect || typeof window === 'undefined') {
      return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardWidth = Math.min(360, vw - 24);
    const estimatedHeight = 220;
    const spaceBelow = vh - (rect.top + rect.height);
    const placeBelow = spaceBelow >= estimatedHeight + 16 || rect.top < estimatedHeight + 16;

    let top = placeBelow
      ? rect.top + rect.height + 14
      : rect.top - estimatedHeight - 14;
    top = Math.max(12, Math.min(vh - estimatedHeight - 12, top));

    const centeredLeft = rect.left + rect.width / 2 - cardWidth / 2;
    const left = Math.max(12, Math.min(vw - cardWidth - 12, centeredLeft));

    return { top, left, width: cardWidth, maxHeight: vh - 24, overflowY: 'auto' };
  }, [rect]);

  if (phase === 'closed' || isAdminRoute) return null;

  if (phase === 'permissions') {
    return (
      <div
        dir={dir}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-welcome-title"
        className="fixed inset-0 z-[90] bg-emerald-deep/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div className="w-full max-w-md rounded-3xl bg-card border border-gold-premium/30 shadow-2xl overflow-hidden">
          <div className="bg-emerald-deep text-ivory px-5 py-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src="/icon-192.png"
                alt="Golden Ahkira"
                className="w-10 h-10 rounded-2xl border border-gold-premium/40 shrink-0 object-cover"
              />
              <div>
                <h2 id="onboarding-welcome-title" className="text-base font-bold">
                  {isAr ? 'مرحباً بك في غولدن آخرة' : 'Welcome to Golden Ahkira'}
                </h2>
                <p className="text-xs text-ivory/75">
                  {isAr
                    ? 'مرحباً بك في غولدن آخرة. لنجهّز هاتفك للحصول على مواقيت صلاة دقيقة وتنبيهات أذان موثوقة.'
                    : "Welcome to Golden Ahkira. Let's prepare your phone so you receive accurate prayer times and reliable Azan notifications."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeAndComplete}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-ivory transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-3">
            {/* Location */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-muted/50 border border-border">
              <div className="flex items-start gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {isAr ? 'الموقع الجغرافي' : 'Location Access'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isAr
                      ? 'لحساب مواقيت الصلاة واتجاه القبلة بدقة'
                      : 'For accurate daily prayer times & Qibla direction'}
                  </p>
                </div>
              </div>
              {locationStatus === 'granted' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-4 h-4" /> {isAr ? 'مفعّل' : 'Allowed'}
                </span>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={locationStatus === 'requesting' || locationStatus === 'unsupported'}
                  onClick={() => void requestLocation()}
                  className="shrink-0 rounded-xl"
                >
                  {locationStatus === 'denied'
                    ? isAr ? 'محظور' : 'Blocked'
                    : isAr ? 'سماح' : 'Allow'}
                </Button>
              )}
            </div>

            {/* Azan Notifications */}
            <div className="p-3 rounded-2xl bg-muted/50 border border-border space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Bell className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {isAr ? 'إشعارات الأذان' : 'Azan Notifications'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {isAr
                        ? 'لتنبيهك بالأذان عند دخول وقت كل صلاة'
                        : 'To give you Azan notifications when prayer time begins'}
                    </p>
                  </div>
                </div>
                {permission === 'granted' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> {isAr ? 'مفعّل' : 'Allowed'}
                  </span>
                ) : notifJustThisTime ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> {isAr ? 'لهذه المرة فقط' : 'This time only'}
                  </span>
                ) : null}
              </div>

              {permission !== 'granted' && !notifJustThisTime && (
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setNotifJustThisTime(true);
                      void unlockAudio();
                    }}
                    className="rounded-xl text-xs text-muted-foreground hover:text-foreground"
                  >
                    {isAr ? 'لهذه المرة فقط' : 'Just this time'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!notifSupported || permission === 'denied'}
                    onClick={() => {
                      void requestPermission();
                      void enableAzanAndUnlock();
                    }}
                    className="shrink-0 rounded-xl"
                  >
                    {permission === 'denied'
                      ? isAr ? 'محظور' : 'Blocked'
                      : isAr ? 'سماح' : 'Allow'}
                  </Button>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={closeAndComplete}
                className="rounded-xl text-muted-foreground"
              >
                {isAr ? 'تخطي' : 'Skip'}
              </Button>
              <Button
                type="button"
                disabled={requestingAll}
                onClick={() => void handleAllowAndStartTour()}
                className="flex-1 rounded-xl bg-emerald-deep hover:bg-emerald-deep/90 text-ivory font-semibold gap-1.5"
              >
                <Compass className="w-4 h-4 text-gold-premium" />
                {requestingAll
                  ? isAr ? 'جارٍ التفعيل...' : 'Enabling...'
                  : isAr ? 'سماح وبدء الجولة' : 'Allow & Start Tour'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Phase 2: Interactive spotlight tour around buttons
  const isLast = stepIndex >= steps.length - 1;
  const NextIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const PrevIcon = dir === 'rtl' ? ChevronRight : ChevronLeft;

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'جولة تعريفية بالتطبيق' : 'App guided tour'}
      className="fixed inset-0 z-[90]"
    >
      {/* Click-blocking backdrop when rect not yet measured */}
      {!rect && <div className="fixed inset-0 bg-emerald-deep/75" />}

      {/* Spotlight ring around target button */}
      {rect && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none transition-all duration-300 ease-out ring-2 ring-gold-premium shadow-2xl"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            borderRadius: currentStep?.borderRadius ?? 16,
            boxShadow: '0 0 0 9999px rgba(8, 28, 22, 0.72), 0 0 24px rgba(212, 175, 55, 0.55)',
          }}
        />
      )}

      {/* Tour explanation card */}
      {currentStep && (
        <div
          style={tooltipStyle}
          className="fixed z-[95] rounded-2xl bg-card border border-gold-premium/40 shadow-2xl p-4 text-foreground transition-all duration-300"
        >
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-premium/15 text-gold-premium text-[11px] font-bold">
              {stepIndex + 1} / {steps.length}
            </span>
            <button
              type="button"
              onClick={closeAndComplete}
              aria-label={isAr ? 'إغلاق الجولة' : 'Close tour'}
              className="w-7 h-7 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h3 className="text-sm font-bold text-foreground mb-1">
            {tr(lang, {
              en: currentStep.titleEn,
              ar: currentStep.titleAr,
              om: currentStep.titleOm,
              am: currentStep.titleAm,
            })}
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed mb-4">
            {tr(lang, {
              en: currentStep.descEn,
              ar: currentStep.descAr,
              om: currentStep.descOm,
              am: currentStep.descAm,
            })}
          </p>

          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={closeAndComplete}
              className="text-xs text-muted-foreground hover:text-foreground px-2.5"
            >
              {isAr ? 'تخطي الجولة' : 'Skip Tour'}
            </Button>

            <div className="flex items-center gap-1.5">
              {stepIndex > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="rounded-xl text-xs gap-1"
                >
                  <PrevIcon className="w-3.5 h-3.5" />
                  {isAr ? 'السابق' : 'Previous'}
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (isLast) closeAndComplete();
                  else setStepIndex((i) => i + 1);
                }}
                className="rounded-xl bg-emerald-deep hover:bg-emerald-deep/90 text-ivory text-xs font-semibold gap-1"
              >
                {isLast ? (isAr ? 'إنهاء' : 'Finish') : (isAr ? 'التالي' : 'Next')}
                {!isLast && <NextIcon className="w-3.5 h-3.5" />}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
