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
  titleOm: string;
  titleAm: string;
  descEn: string;
  descAr: string;
  descOm: string;
  descAm: string;
  padding?: number;
  borderRadius?: number;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'tour-btn',
    selector: '[data-tour="tour-btn"]',
    titleEn: 'Interactive App Tour',
    titleAr: 'جولة التطبيق التفاعلية',
    titleOm: 'Daawwannaa Appii',
    titleAm: 'የመተግበሪያ ጉብኝት',
    descEn: 'Tap this compass icon anytime to replay the guided tour of Golden Ahkira.',
    descAr: 'اضغط على أيقونة البوصلة هذه في أي وقت لإعادة الجولة التعريفية في Golden Ahkira.',
    descOm: 'Yeroo barbaaddetti mallattoo kana tuquun daawwannaa appii irra deebi’i.',
    descAm: 'መተግበሪያውን ለመጎብኘት ይህን ቁልፍ በማንኛውም ጊዜ ይንኩ።',
    padding: 6,
    borderRadius: 9999,
  },
  {
    id: 'theme-btn',
    selector: '[data-tour="theme-btn"]',
    titleEn: 'Night & Day Mode',
    titleAr: 'الوضع الليلي والنهاري',
    titleOm: 'Haala Halkanii fi Guyyaa',
    titleAm: 'የሌሊት እና የቀን ገጽታ',
    descEn: 'Switch between comfortable Night Mode and bright Day Mode with one tap.',
    descAr: 'بدّل بين الوضع الليلي المريح والوضع النهاري بضغطة واحدة.',
    descOm: 'Haala halkanii fi guyyaa gidduutti tuqaa tokkoon jijjiiri.',
    descAm: 'በአንድ ንክኪ በሌሊት እና በቀን ገጽታ መካከል ይቀያይሩ።',
    padding: 6,
    borderRadius: 9999,
  },
  {
    id: 'search',
    selector: '[data-tour="search-btn"]',
    titleEn: 'Quick Search',
    titleAr: 'البحث السريع',
    titleOm: 'Barbaacha Ariifataa',
    titleAm: 'ፈጣን ፍለጋ',
    descEn: 'Search Surahs, Azkar, Duas, and Islamic learning topics from anywhere on the home screen.',
    descAr: 'ابحث عن السور والأذكار والأدعية والمواضيع الإسلامية بسرعة من الشاشة الرئيسية.',
    descOm: 'Suuraawwan, Azkaara, Du’aa fi barnoota Islaamaa ariitiin barbaadi.',
    descAm: 'ሱራዎችን፣ አዝካርን፣ ዱዓዎችን እና የእስልምና ትምህርቶችን በፍጥነት ይፈልጉ።',
    padding: 6,
    borderRadius: 9999,
  },
  {
    id: 'notifications',
    selector: '[data-tour="notifications-btn"]',
    titleEn: 'Azan & Prayer Notifications',
    titleAr: 'تنبيهات الأذان والصلاة',
    titleOm: 'Beeksisa Azaanaa fi Salaataa',
    titleAm: 'የአዛን እና የሶላት ማሳወቂያዎች',
    descEn: 'Open your Azan notification settings and customize your prayer alerts.',
    descAr: 'افتح إعدادات تنبيهات الأذان وخصّص إشعارات الصلاة الخاصة بك.',
    descOm: 'Qindaa’ina beeksisa Azaanaa fi salaataa sirreessi.',
    descAm: 'የአዛን እና የሶላት ማሳወቂያ ቅንብሮችን ያስተካክሉ።',
    padding: 6,
    borderRadius: 9999,
  },
  {
    id: 'spotlight-features',
    selector: '[data-tour="spotlight-features"]',
    titleEn: 'Daily Essentials',
    titleAr: 'الأساسيات اليومية',
    titleOm: 'Barbaachisoo Guyyaa',
    titleAm: 'ዕለታዊ ዋና ተግባራት',
    descEn: 'One-tap access to Azkar, Daily Challenges, Hijri Calendar, Islamic Learning, Journal, and Offline Recitations.',
    descAr: 'وصول سريع إلى الأذكار، والتحديات اليومية، والتقويم الهجري، والتعلّم الإسلامي، ومجلتك، وتحميل التلاوات.',
    descOm: 'Tuqaa tokkoon Azkaara, Qormaata Guyyaa, Hijraa, Barnoota, Jurnaalii fi Qiraatii argadhu.',
    descAm: 'በአንድ ንክኪ አዝካር፣ ዕለታዊ ፈተናዎች፣ ሂጅሪ፣ ትምህርት፣ ማስታወሻ እና ቅራት ያግኙ።',
    padding: 8,
    borderRadius: 20,
  },
  {
    id: 'prayer-card',
    selector: '[data-tour="prayer-card"]',
    titleEn: 'Live Prayer Times & Azan',
    titleAr: 'مواقيت الصلاة والأذان المباشر',
    titleOm: 'Yeroo Salaataa fi Azaana Kallattii',
    titleAm: 'የሶላት ጊዜያት እና አዛን',
    descEn: 'See the live countdown to the next prayer, your daily prayer schedule, and Azan status.',
    descAr: 'تابع العد التنازلي للصلاة القادمة وجدول الصلوات اليومي وحالة الأذان.',
    descOm: 'Lakkoofsa yeroo salaata itti aanuu fi sagantaa guyyaa hordofi.',
    descAm: 'ቀጣዩን ሶላት ቆጠራ እና የዕለቱን የሶላት ሰዓታት ይመልከቱ።',
    padding: 8,
    borderRadius: 24,
  },
  {
    id: 'quick-actions',
    selector: '[data-tour="quick-actions"]',
    titleEn: 'All Main App Buttons',
    titleAr: 'جميع أزرار التطبيق الرئيسية',
    titleOm: 'Qabduuwwan Appii Hunda',
    titleAm: 'ሁሉም ዋና የመተግበሪያ ቁልፎች',
    descEn: 'Easy access to Qur’an Reader, Prayer Times, Qibla, Five Pillars, Quizzes, Education, Tasbih, Community, and more.',
    descAr: 'وصول سهل للقرآن، ومواقيت الصلاة، والقبلة، وأركان الإسلام، والاختبارات، والمسبحة، والمجتمع.',
    descOm: 'Qur’aana, Salaata, Qiblaa, Utubaawwan Shan, Qormaata, Tasbiihaa fi Hawaasa salphaatti argadhu.',
    descAm: 'ቁርአን፣ ሶላት፣ ቂብላ፣ አምስቱ መሰረቶች፣ ፈተናዎች፣ ተስቢህ እና ማህበረሰብን በቀላሉ ይክፈቱ።',
    padding: 8,
    borderRadius: 20,
  },
  {
    id: 'qibla-nav',
    selector: '[data-tour="qibla-nav"]',
    titleEn: 'Bottom Navigation & Qibla',
    titleAr: 'التنقل السفلي وبوصلة القبلة',
    titleOm: 'Qiblaa fi Qajeelfama Jalaa',
    titleAm: 'የታችኛው ማውጫ እና ቂብላ',
    descEn: 'Switch quickly between Home, Qur’an, Qibla Compass, Community, and Profile.',
    descAr: 'انتقل بسرعة بين الرئيسية، والقرآن، وبوصلة القبلة، والمجتمع، والملف الشخصي.',
    descOm: 'Mana, Qur’aana, Qiblaa, Hawaasa fi Profaayilii gidduutti ariitiin jijjiiri.',
    descAm: 'በመነሻ፣ ቁርአን፣ ቂብላ፣ ማህበረሰብ እና መገለጫ መካከል በፍጥነት ይንቀሳቀሱ።',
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
