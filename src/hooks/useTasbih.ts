import { useState, useEffect } from 'react';

export interface TasbihHistory {
  id: string;
  name: string;
  count: number;
  date: string;
}

export const DHIKR_PRESETS = [
  { id: 'subhanallah', en: 'SubhanAllah', ar: 'سبحان الله', target: 33 },
  { id: 'alhamdulillah', en: 'Alhamdulillah', ar: 'الحمد لله', target: 33 },
  { id: 'allahuakbar', en: 'Allahu Akbar', ar: 'الله أكبر', target: 34 },
  { id: 'la-ilaha-illallah', en: 'La ilaha illallah', ar: 'لا إله إلا الله', target: 100 },
  { id: 'astaghfirullah', en: 'Astaghfirullah', ar: 'أستغفر الله', target: 100 },
  { id: 'salawat', en: 'Salawat', ar: 'اللهم صل على محمد', target: 100 },
];

export function useTasbih() {
  const [count, setCount] = useState<number>(() => {
    const saved = localStorage.getItem('tasbih-count');
    return saved ? parseInt(saved) : 0;
  });

  const [target, setTarget] = useState<number>(() => {
    const saved = localStorage.getItem('tasbih-target');
    return saved ? parseInt(saved) : 33;
  });

  const [selectedDhikr, setSelectedDhikr] = useState(DHIKR_PRESETS[0]);

  useEffect(() => {
    localStorage.setItem('tasbih-count', count.toString());
  }, [count]);

  useEffect(() => {
    localStorage.setItem('tasbih-target', target.toString());
  }, [target]);

  const increment = () => {
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    setCount(prev => prev + 1);
  };

  const decrement = () => {
    setCount(prev => Math.max(0, prev - 1));
  };

  const reset = () => {
    setCount(0);
  };

  const changeDhikr = (dhikrId: string) => {
    const dhikr = DHIKR_PRESETS.find(d => d.id === dhikrId);
    if (dhikr) {
      setSelectedDhikr(dhikr);
      setTarget(dhikr.target);
      setCount(0);
    }
  };

  return {
    count,
    target,
    setTarget,
    selectedDhikr,
    increment,
    decrement,
    reset,
    changeDhikr
  };
}
