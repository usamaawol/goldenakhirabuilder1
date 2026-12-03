import { useState, useMemo, useEffect } from 'react';
import { getHijriDate, getGregorianFromHijri, getDaysInHijriMonth, HIJRI_MONTH_NAMES, ISLAMIC_EVENTS } from '@/lib/hijriUtils';

export function useHijriCalendar() {
  const [adjustment, setAdjustment] = useState<number>(() => {
    const saved = localStorage.getItem('hijri-adjustment');
    return saved ? parseInt(saved) : 0;
  });

  const today = useMemo(() => new Date(), []);
  const todayHijri = useMemo(() => getHijriDate(today, adjustment), [today, adjustment]);

  const [viewDate, setViewDate] = useState({
    month: todayHijri.month,
    year: todayHijri.year
  });

  useEffect(() => {
    localStorage.setItem('hijri-adjustment', adjustment.toString());
  }, [adjustment]);

  const nextMonth = () => {
    setViewDate(prev => {
      if (prev.month === 12) return { month: 1, year: prev.year + 1 };
      return { ...prev, month: prev.month + 1 };
    });
  };

  const prevMonth = () => {
    setViewDate(prev => {
      if (prev.month === 1) return { month: 12, year: prev.year - 1 };
      return { ...prev, month: prev.month - 1 };
    });
  };

  const goToToday = () => {
    setViewDate({ month: todayHijri.month, year: todayHijri.year });
  };

  const calendarDays = useMemo(() => {
    const daysInMonth = getDaysInHijriMonth(viewDate.month, viewDate.year);
    const firstDayGregorian = getGregorianFromHijri(1, viewDate.month, viewDate.year);
    
    // Hijri weeks also have 7 days. We calculate the starting day of the week (0 = Sunday)
    const startDayOfWeek = firstDayGregorian.getDay();
    
    const days = [];
    
    // Padding for the previous month
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Days of the current month
    for (let day = 1; day <= daysInMonth; day++) {
      const gDate = getGregorianFromHijri(day, viewDate.month, viewDate.year);
      const events = ISLAMIC_EVENTS.filter(e => e.day === day && e.month === viewDate.month);
      
      days.push({
        day,
        gDate,
        isToday: todayHijri.day === day && todayHijri.month === viewDate.month && todayHijri.year === viewDate.year,
        events
      });
    }
    
    return days;
  }, [viewDate, todayHijri]);

  return {
    todayHijri,
    viewDate,
    calendarDays,
    adjustment,
    setAdjustment,
    nextMonth,
    prevMonth,
    goToToday,
    monthName: HIJRI_MONTH_NAMES[viewDate.month - 1]
  };
}
