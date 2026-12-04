import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Info, Settings2, Star } from 'lucide-react';
import { useHijriCalendar } from '@/hooks/useHijriCalendar';
import { useLang } from '@/contexts/langContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DateTime } from 'luxon';

import { getHijriDate, getGregorianFromHijri, getDaysInHijriMonth, HIJRI_MONTH_NAMES, ISLAMIC_EVENTS } from '@/lib/hijriUtils';

const HijriCalendar: React.FC = () => {
  const { t, lang } = useLang();
  const {
    todayHijri,
    viewDate,
    calendarDays,
    adjustment,
    setAdjustment,
    nextMonth,
    prevMonth,
    goToToday,
    monthName
  } = useHijriCalendar();

  const weekDays = lang === 'ar' 
    ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-6">
      {/* Calendar Header Card */}
      <Card className="border-gold-premium/20 bg-white/80 backdrop-blur-sm overflow-hidden rounded-[2rem]">
        <CardHeader className="pb-4 border-b border-emerald-deep/5">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-deep flex items-center justify-center text-white shadow-lg shadow-emerald-deep/20">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-xl text-emerald-deep font-bold">
                  {lang === 'ar' ? monthName.ar : monthName.en} {viewDate.year}
                </CardTitle>
                <p className="text-xs text-muted-foreground uppercase tracking-widest font-medium">
                  Hijri Calendar
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={prevMonth} className="rounded-full text-emerald-soft hover:bg-emerald-soft/10">
                <ChevronLeft className={cn("w-5 h-5", lang === 'ar' && "rotate-180")} />
              </Button>
              <Button variant="ghost" size="sm" onClick={goToToday} className="text-xs font-bold text-emerald-deep hover:bg-emerald-soft/10 px-3">
                {lang === 'ar' ? 'اليوم' : 'Today'}
              </Button>
              <Button variant="ghost" size="icon" onClick={nextMonth} className="rounded-full text-emerald-soft hover:bg-emerald-soft/10">
                <ChevronRight className={cn("w-5 h-5", lang === 'ar' && "rotate-180")} />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-4">
          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {weekDays.map(day => (
              <div key={day} className="text-center py-2 text-[10px] font-bold text-emerald-soft/60 uppercase tracking-tighter">
                {day}
              </div>
            ))}
            
            {calendarDays.map((day, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "relative aspect-square rounded-2xl flex flex-col items-center justify-center transition-all",
                  !day ? "opacity-0" : "hover:bg-emerald-soft/5 cursor-default border border-transparent",
                  day?.isToday && "bg-emerald-deep text-white shadow-lg shadow-emerald-deep/20",
                  day?.events.length > 0 && !day?.isToday && "border-gold-premium/30 bg-gold-premium/5"
                )}
              >
                {day && (
                  <>
                    <span className={cn(
                      "text-sm font-bold",
                      day.isToday ? "text-white" : "text-emerald-deep"
                    )}>
                      {day.day}
                    </span>
                    <span className={cn(
                      "text-[8px] opacity-60 font-medium",
                      day.isToday ? "text-ivory/80" : "text-muted-foreground"
                    )}>
                      {DateTime.fromJSDate(day.gDate).toFormat('d')}
                    </span>
                    {day.events.length > 0 && (
                      <div className={cn(
                        "absolute top-1 right-1 w-1.5 h-1.5 rounded-full",
                        day.isToday ? "bg-gold-premium" : "bg-gold-premium"
                      )} />
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Adjustment Controls */}
          <div className="mt-6 pt-4 border-t border-emerald-deep/5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Settings2 className="w-3 h-3" />
              <span>{lang === 'ar' ? 'تعديل التاريخ:' : 'Adjustment:'}</span>
              <div className="flex bg-emerald-soft/5 rounded-lg p-0.5 border border-emerald-deep/5">
                {[-1, 0, 1].map(val => (
                  <button
                    key={val}
                    onClick={() => setAdjustment(val)}
                    className={cn(
                      "w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold transition-all",
                      adjustment === val ? "bg-white text-emerald-deep shadow-sm" : "text-emerald-soft/60 hover:text-emerald-deep"
                    )}
                  >
                    {val > 0 ? `+${val}` : val}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-emerald-soft/70 font-medium">
              <Info className="w-3 h-3" />
              <span>{lang === 'ar' ? 'تقويم أم القرى (السعودية)' : 'Saudi Umm al-Qura'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Important Dates Card */}
      <Card className="border-gold-premium/20 bg-white/80 backdrop-blur-sm rounded-[2rem] overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold text-emerald-deep flex items-center gap-2">
            <Star className="w-4 h-4 text-gold-premium fill-gold-premium" />
            {lang === 'ar' ? 'المناسبات الإسلامية' : 'Important Islamic Dates'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pb-6">
          {ISLAMIC_EVENTS.filter(e => e.month === viewDate.month).length > 0 ? (
            ISLAMIC_EVENTS.filter(e => e.month === viewDate.month).map((event, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-2xl bg-emerald-soft/5 border border-emerald-deep/5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gold-premium/10 flex items-center justify-center text-gold-premium font-bold text-xs">
                    {event.day}
                  </div>
                  <span className="text-xs font-bold text-emerald-deep">
                    {lang === 'ar' ? event.nameAr : event.name}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-soft/40" />
              </div>
            ))
          ) : (
            <p className="text-xs text-center py-4 text-muted-foreground italic">
              {lang === 'ar' ? 'لا توجد مناسبات في هذا الشهر' : 'No major occasions this month'}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default HijriCalendar;
