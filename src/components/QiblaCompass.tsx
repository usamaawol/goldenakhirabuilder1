import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  MapPin,
  RefreshCw,
  AlertTriangle,
  Info,
  CheckCircle2,
  Navigation,
} from 'lucide-react';
import { useQibla } from '@/hooks/useQibla';
import { useLang } from '@/contexts/langContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

const CARDINALS = [
  { label: 'N', angle: 0, major: true, north: true },
  { label: 'NE', angle: 45, major: false, north: false },
  { label: 'E', angle: 90, major: true, north: false },
  { label: 'SE', angle: 135, major: false, north: false },
  { label: 'S', angle: 180, major: true, north: false },
  { label: 'SW', angle: 225, major: false, north: false },
  { label: 'W', angle: 270, major: true, north: false },
  { label: 'NW', angle: 315, major: false, north: false },
];

function getCardinalLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

const QiblaCompass: React.FC = () => {
  const { lang } = useLang();
  const {
    qiblaDirection,
    unwrappedRoseRotation,
    unwrappedNeedleRotation,
    distanceKm,
    compassHeading,
    isAligned,
    locationError,
    sensorError,
    isLoading,
    isPermissionGranted,
    requiresOrientationPermission,
    isSupported,
    hasLiveSensor,
    sensorUnavailable,
    needsCalibration,
    requestLocation,
    enableCompass,
    coords,
  } = useQibla();

  const [showInstructions, setShowInstructions] = useState(false);

  return (
    <Card className="w-full max-w-lg mx-auto bg-card border-border dark:bg-gradient-to-b dark:from-[#18181B] dark:to-[#111114] dark:border-[#29292E] overflow-hidden rounded-[2rem] premium-shadow">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start gap-2">
          <div>
            <CardTitle className="text-foreground flex items-center gap-2 text-lg">
              <Compass className="w-5 h-5 text-primary" />
              {lang === 'ar' ? 'بوصلة القبلة' : 'Qibla Compass'}
            </CardTitle>
            <CardDescription className="text-muted-foreground text-xs mt-0.5">
              {coords
                ? `${coords.latitude.toFixed(2)}°, ${coords.longitude.toFixed(2)}°${distanceKm ? ` · ${distanceKm.toLocaleString()} km` : ''}`
                : (lang === 'ar' ? 'حدد اتجاه الكعبة المشرفة' : 'Find the direction of the Kaaba')}
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void requestLocation()}
              aria-label={lang === 'ar' ? 'تحديث الموقع' : 'Refresh location'}
              className="text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full"
            >
              <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowInstructions(!showInstructions)}
              aria-label={lang === 'ar' ? 'تعليمات الاستخدام' : 'Compass instructions'}
              className="text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full"
            >
              <Info className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col items-center space-y-5 pt-3">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-14"
            >
              <RefreshCw className="w-10 h-10 text-primary animate-spin mb-3" />
              <p className="text-muted-foreground text-sm font-medium">
                {lang === 'ar' ? 'جاري تحديد الموقع...' : 'Determining location...'}
              </p>
            </motion.div>
          ) : !coords ? (
            <motion.div
              key="permission"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center text-center py-8 px-4"
            >
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
                <MapPin className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                {lang === 'ar' ? 'مطلوب الوصول إلى الموقع' : 'Location Access Needed'}
              </h3>
              <p className="text-xs text-muted-foreground mb-6 max-w-xs leading-relaxed">
                {locationError ||
                  (lang === 'ar'
                    ? 'لحساب اتجاه القبلة بدقة لموقعك الحالي، يرجى السماح بالوصول إلى الموقع.'
                    : 'To calculate the precise Qibla bearing for your current position, please allow location access.')}
              </p>
              <Button
                onClick={() => void requestLocation()}
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-7 py-5 h-auto text-sm font-bold"
              >
                {lang === 'ar' ? 'تفعيل الموقع' : 'Enable Location'}
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="compass"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full flex flex-col items-center"
            >
              {/* Status / Alignment Pill */}
              <div className="mb-4">
                {isAligned ? (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {lang === 'ar' ? 'أنت باتجاه القبلة' : 'Aligned with Qibla'}
                  </div>
                ) : hasLiveSensor ? (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-semibold">
                    <Navigation className="w-3.5 h-3.5" />
                    {lang === 'ar' ? 'البوصلة التلقائية نشطة' : 'Live automatic compass active'}
                  </div>
                ) : requiresOrientationPermission && !isPermissionGranted ? (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                    <Compass className="w-3.5 h-3.5" />
                    {lang === 'ar' ? 'يتطلب إذن مستشعر البوصلة' : 'Compass sensor permission needed'}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-secondary border border-border text-muted-foreground text-xs font-medium">
                    <Compass className="w-3.5 h-3.5 text-primary" />
                    {lang === 'ar' ? 'الشمال للأعلى · زاوية القبلة من الشمال' : 'True-North Qibla Bearing'}
                  </div>
                )}
              </div>

              {/* Rotating SVG Compass Dial */}
              <div
                className={cn(
                  'relative w-64 h-64 sm:w-72 sm:h-72 mb-6 rounded-full transition-shadow duration-300 dark:drop-shadow-[0_0_24px_rgba(229,184,75,0.12)]',
                  isAligned && 'gold-glow-strong'
                )}
              >
                {/* Fixed top lubber line */}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
                  <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[9px] border-l-transparent border-r-transparent border-t-gold-premium" />
                </div>

                <svg viewBox="0 0 320 320" className="w-full h-full drop-shadow-md">
                  <defs>
                    <linearGradient id="bezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="hsl(var(--border))" />
                      <stop offset="50%" stopColor="hsl(var(--muted))" />
                      <stop offset="100%" stopColor="hsl(var(--border))" />
                    </linearGradient>
                  </defs>
                  {/* Outer Metallic/Border Bezel */}
                  <circle cx="160" cy="160" r="154" fill="url(#bezelGrad)" />
                  <circle cx="160" cy="160" r="142" className="fill-card stroke-border" strokeWidth="2" />
                  <circle cx="160" cy="160" r="108" fill="none" className="stroke-border/60" strokeWidth="1" />
                </svg>

                {/* Rotating Compass Rose Layer */}
                <div
                  data-testid="qibla-rose-layer"
                  className="absolute inset-0 transition-transform duration-150 ease-out pointer-events-none"
                  style={{ transform: `rotate(${unwrappedRoseRotation}deg)` }}
                >
                  <svg viewBox="0 0 320 320" className="w-full h-full">
                    {/* 72 degree tick marks */}
                    {Array.from({ length: 72 }).map((_, i) => {
                      const deg = i * 5;
                      const isMajor = deg % 30 === 0;
                      const isMedium = deg % 15 === 0;
                      const y1 = 22;
                      const y2 = isMajor ? 34 : isMedium ? 30 : 27;
                      return (
                        <line
                          key={deg}
                          x1="160"
                          y1={y1}
                          x2="160"
                          y2={y2}
                          transform={`rotate(${deg} 160 160)`}
                          className={cn(
                            deg === 0
                              ? 'stroke-destructive'
                              : isMajor
                                ? 'stroke-foreground/75'
                                : 'stroke-muted-foreground/45'
                          )}
                          strokeWidth={isMajor ? 2 : 1}
                          strokeLinecap="round"
                        />
                      );
                    })}

                    {/* 8-point decorative compass star */}
                    {[0, 90, 180, 270].map((deg) => (
                      <polygon
                        key={`major-${deg}`}
                        points="160,64 167,153 160,160 153,153"
                        transform={`rotate(${deg} 160 160)`}
                        className={deg === 0 ? 'fill-destructive/80' : 'fill-foreground/20'}
                      />
                    ))}
                    {[45, 135, 225, 315].map((deg) => (
                      <polygon
                        key={`minor-${deg}`}
                        points="160,84 164,154 160,160 156,154"
                        transform={`rotate(${deg} 160 160)`}
                        className="fill-muted-foreground/20"
                      />
                    ))}

                    {/* Cardinal & Intercardinal Labels */}
                    {CARDINALS.map(({ label, angle, major, north }) => {
                      const rad = ((angle - 90) * Math.PI) / 180;
                      const radius = major ? 52 : 70;
                      const x = 160 + radius * Math.cos(rad);
                      const y = 160 + radius * Math.sin(rad);
                      return (
                        <text
                          key={label}
                          x={x}
                          y={y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          transform={`rotate(${-unwrappedRoseRotation} ${x} ${y})`}
                          className={cn(
                            'font-bold select-none',
                            north
                              ? 'fill-destructive text-base'
                              : major
                                ? 'fill-foreground text-sm'
                                : 'fill-muted-foreground text-[11px]'
                          )}
                        >
                          {label}
                        </text>
                      );
                    })}
                  </svg>
                </div>

                {/* Rotating Qibla Needle Layer (relativeQiblaAngle = qiblaBearing - deviceHeading) */}
                <div
                  data-testid="qibla-needle-layer"
                  className="absolute inset-0 transition-transform duration-150 ease-out pointer-events-none"
                  style={{ transform: `rotate(${unwrappedNeedleRotation}deg)` }}
                >
                  <svg viewBox="0 0 320 320" className="w-full h-full">
                    <defs>
                      <linearGradient id="qiblaTipGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#D5B66D" />
                        <stop offset="100%" stopColor="#B8892E" />
                      </linearGradient>
                    </defs>
                    {/* Qibla Pointer (Gold Tip) */}
                    <polygon points="160,36 168,160 152,160" fill="url(#qiblaTipGrad)" />
                    {/* Opposite Tail */}
                    <polygon points="160,262 167,160 153,160" fill="#103C32" opacity="0.85" />
                    {/* Kaaba Badge near tip */}
                    <circle cx="160" cy="48" r="13" fill="#103C32" stroke="#D5B66D" strokeWidth="2" />
                    <text x="160" y="49" textAnchor="middle" dominantBaseline="central" fontSize="13">
                      🕋
                    </text>
                    {/* Center Pivot Cap */}
                    <circle cx="160" cy="160" r="10" fill="#103C32" stroke="#D5B66D" strokeWidth="2.5" />
                    <circle cx="160" cy="160" r="3.5" fill="#D5B66D" />
                  </svg>
                </div>
              </div>

              {/* Data cards */}
              <div className="grid grid-cols-2 gap-3 w-full">
                <div className="bg-secondary/70 dark:bg-[#141417] rounded-2xl p-3.5 border border-border dark:border-[#29292E] text-center">
                  <span className="text-[11px] text-muted-foreground block mb-0.5">
                    {lang === 'ar' ? 'زاوية القبلة' : 'Qibla Bearing'}
                  </span>
                  <span className="text-xl font-bold text-foreground dark:text-gold-premium tabular-nums">
                    {Math.round(qiblaDirection ?? 0)}°{' '}
                    <span className="text-xs font-semibold text-primary">
                      {getCardinalLabel(qiblaDirection ?? 0)}
                    </span>
                  </span>
                </div>
                <div className="bg-secondary/70 dark:bg-[#141417] rounded-2xl p-3.5 border border-border dark:border-[#29292E] text-center">
                  <span className="text-[11px] text-muted-foreground block mb-0.5">
                    {lang === 'ar' ? 'اتجاه جهازك' : 'Device Heading'}
                  </span>
                  <span className="text-xl font-bold text-foreground dark:text-gold-premium tabular-nums">
                    {compassHeading !== null
                      ? `${Math.round(compassHeading)}° ${getCardinalLabel(compassHeading)}`
                      : (lang === 'ar' ? 'غير متاح' : 'No Sensor')}
                  </span>
                </div>
              </div>

              {/* iOS explicit one-time permission button */}
              {requiresOrientationPermission && !isPermissionGranted && isSupported && (
                <Button
                  onClick={() => void enableCompass()}
                  className="mt-4 bg-primary hover:bg-primary/90 text-primary-foreground w-full rounded-xl font-semibold"
                >
                  <Compass className="w-4 h-4 mr-2" />
                  {lang === 'ar' ? 'تفعيل البوصلة التلقائية' : 'Enable Compass'}
                </Button>
              )}

              {/* Calibration notice only when needed */}
              {hasLiveSensor && needsCalibration && (
                <Alert className="mt-4 border-amber-500/40 bg-amber-500/10">
                  <Info className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <AlertDescription className="text-xs text-foreground">
                    {lang === 'ar'
                      ? 'دقة البوصلة منخفضة. حرّك هاتفك على شكل رقم 8 للمعايرة.'
                      : 'Compass reading may need calibration. Move your phone in a figure-8 motion away from metal.'}
                  </AlertDescription>
                </Alert>
              )}

              {/* Clear fallback when device has no compass sensor */}
              {sensorUnavailable && isPermissionGranted && (
                <Alert className="mt-4 border-border bg-secondary/60">
                  <Info className="h-4 w-4 text-primary" />
                  <AlertDescription className="text-xs text-muted-foreground">
                    {lang === 'ar'
                      ? 'لا يتوفر مستشعر بوصلة نشط على هذا الجهاز. يتم عرض زاوية القبلة بالنسبة للشمال الحقيقي.'
                      : 'No live compass sensor detected on this device/browser. Showing Qibla bearing relative to True North.'}
                  </AlertDescription>
                </Alert>
              )}

              {(sensorError || locationError) && (
                <Alert className="mt-4 border-destructive/30 bg-destructive/5">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  <AlertDescription className="text-xs text-destructive">
                    {sensorError || locationError}
                  </AlertDescription>
                </Alert>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Instructions panel */}
        {showInstructions && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="w-full bg-secondary/70 p-4 rounded-2xl border border-border overflow-hidden"
          >
            <h4 className="font-bold text-foreground mb-2 flex items-center gap-2 text-sm">
              <Info className="w-4 h-4 text-primary" />
              {lang === 'ar' ? 'طريقة الاستخدام' : 'How to use'}
            </h4>
            <ul className="text-xs space-y-2 text-muted-foreground">
              <li className="flex gap-2">
                <span className="text-primary font-bold">1.</span>
                {lang === 'ar'
                  ? 'امسك جهازك بشكل مسطح وموازي للأرض.'
                  : 'Hold your device flat (parallel to the ground).'}
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold">2.</span>
                {lang === 'ar'
                  ? 'ابتعد عن المعادن الكبيرة والأجهزة الإلكترونية.'
                  : 'Move away from large metal objects or electronics.'}
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold">3.</span>
                {lang === 'ar'
                  ? 'حرّك هاتفك على شكل رقم 8 لمعايرة البوصلة عند الحاجة.'
                  : 'Calibrate by moving your phone in a figure-8 motion if needed.'}
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold">4.</span>
                {lang === 'ar'
                  ? 'تتحرك إبرة الكعبة تلقائياً لتشير نحو مكة المكرمة.'
                  : 'The gold Kaaba pointer rotates automatically to point toward Makkah.'}
              </li>
            </ul>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
};

export default QiblaCompass;
