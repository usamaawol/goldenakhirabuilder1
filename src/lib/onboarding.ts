export const ONBOARDING_STORAGE_KEY = 'golden-akhira-onboarding-v1';
export const START_TOUR_EVENT = 'golden-akhira-start-tour';

export interface OnboardingState {
  completed: boolean;
  completedAt?: string;
}

export interface TourStep {
  id: string;
  selector: string;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  padding?: number;
  borderRadius?: number;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'search',
    selector: '[data-tour="search-btn"]',
    titleEn: 'Quick Search',
    titleAr: 'البحث السريع',
    descEn: 'Search Surahs, Azkar, Duas, and Islamic learning topics from anywhere on the home screen.',
    descAr: 'ابحث عن السور والأذكار والأدعية والمواضيع الإسلامية بسرعة من الشاشة الرئيسية.',
    padding: 6,
    borderRadius: 9999,
  },
  {
    id: 'notifications',
    selector: '[data-tour="notifications-btn"]',
    titleEn: 'Azan & Prayer Notifications',
    titleAr: 'تنبيهات الأذان والصلاة',
    descEn: 'Open your Azan notification settings and customize your prayer alerts.',
    descAr: 'افتح إعدادات تنبيهات الأذان وخصّص إشعارات الصلاة الخاصة بك.',
    padding: 6,
    borderRadius: 9999,
  },
  {
    id: 'spotlight-features',
    selector: '[data-tour="spotlight-features"]',
    titleEn: 'Daily Essentials',
    titleAr: 'الأساسيات اليومية',
    descEn: 'One-tap access to Azkar, your Quran Goal, Hijri Calendar, Islamic Learning, and Personal Journal.',
    descAr: 'وصول سريع إلى الأذكار، وهدف القرآن، والتقويم الهجري، والتعلّم الإسلامي، ومجلتك الشخصية.',
    padding: 8,
    borderRadius: 20,
  },
  {
    id: 'prayer-card',
    selector: '[data-tour="prayer-card"]',
    titleEn: 'Live Prayer Times & Azan',
    titleAr: 'مواقيت الصلاة والأذان المباشر',
    descEn: 'See the live countdown to the next prayer, your daily prayer schedule, and Azan status.',
    descAr: 'تابع العد التنازلي للصلاة القادمة وجدول الصلوات اليومي وحالة الأذان.',
    padding: 8,
    borderRadius: 24,
  },
  {
    id: 'quick-actions',
    selector: '[data-tour="quick-actions"]',
    titleEn: 'Quick Actions',
    titleAr: 'إجراءات سريعة',
    descEn: 'Explore Islamic Education, Learning Progress, Dua Library, Digital Tasbih, and Daily Challenges.',
    descAr: 'استكشف التعليم الإسلامي، وتقدّم التعلّم، ومكتبة الأدعية، والمسبحة الرقمية، والتحديات اليومية.',
    padding: 8,
    borderRadius: 20,
  },
  {
    id: 'qibla-nav',
    selector: '[data-tour="qibla-nav"]',
    titleEn: 'Qibla Compass',
    titleAr: 'بوصلة القبلة',
    descEn: 'Tap here anytime to find the accurate Kaaba direction from your location.',
    descAr: 'اضغط هنا في أي وقت لمعرفة اتجاه القبلة بدقة من موقعك.',
    padding: 8,
    borderRadius: 9999,
  },
];

export function hasCompletedOnboarding(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<OnboardingState>;
    return Boolean(parsed.completed);
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const payload: OnboardingState = {
      completed: true,
      completedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function triggerAppTour(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(START_TOUR_EVENT));
  }
}
