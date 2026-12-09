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
    id: 'quick-azkar',
    selector: '[data-tour="quick-azkar"]',
    titleEn: 'Daily Azkar',
    titleAr: 'الأذكار اليومية',
    titleOm: 'Azkaara Guyyaa',
    titleAm: 'ዕለታዊ አዝካር',
    descEn: 'Read morning, evening, sleep, and after-salah remembrances with a live counter.',
    descAr: 'اقرأ أذكار الصباح والمساء والنوم وما بعد الصلاة مع عدّاد تفاعلي.',
    descOm: 'Azkaara ganamaa, galgalaa, hirribaa fi salaata boodaa lakkaa’aa dubbisi.',
    descAm: 'የጠዋት፣ የማታ፣ የእንቅልፍ እና ከሶላት በኋላ አዝካሮችን በቆጣሪ ያንብቡ።',
    padding: 6,
    borderRadius: 16,
  },
  {
    id: 'quick-learning',
    selector: '[data-tour="quick-learning"]',
    titleEn: 'Islamic Education',
    titleAr: 'التعلّم الإسلامي',
    titleOm: 'Barnoota Islaamaa',
    titleAm: 'የእስልምና ትምህርት',
    descEn: 'Explore structured Islamic lessons, Five Pillars, quizzes, and your learning progress.',
    descAr: 'استكشف دروساً إسلامية منظمة وأركان الإسلام والاختبارات وتقدّمك التعليمي.',
    descOm: 'Barnoota Islaamaa qindaa’e, utubaawwan shan, qormaataa fi guddina kee hordofi.',
    descAm: 'የተደራጁ የእስልምና ትምህርቶችን፣ አምስቱን መሰረቶች እና ፈተናዎችን ይመልከቱ።',
    padding: 6,
    borderRadius: 16,
  },
  {
    id: 'quick-journal',
    selector: '[data-tour="quick-journal"]',
    titleEn: 'Personal Journal',
    titleAr: 'المجلة الشخصية',
    titleOm: 'Jurnaalii Dhuunfaa',
    titleAm: 'የግል ማስታወሻ',
    descEn: 'Write private daily reflections, gratitude notes, and Qur’an insights.',
    descAr: 'دوّن تأملاتك اليومية ومشاعر الامتنان وخواطرك القرآنية بخصوصية تامة.',
    descOm: 'Yaadannoo guyyaa, galataa fi hubannoo Qur’aanaa dhuunfaatti barreessi.',
    descAm: 'የዕለት ሀሳቦችን፣ ምስጋናን እና የቁርአን ግንዛቤዎችን በግል ይጻፉ።',
    padding: 6,
    borderRadius: 16,
  },
  {
    id: 'quran-nav',
    selector: '[data-tour="quran-nav"]',
    titleEn: 'Qur’an Reader & Audio',
    titleAr: 'القرآن الكريم والتلاوة',
    titleOm: 'Qur’aana & Qiraatii',
    titleAm: 'ቁርአን እና ቅራት',
    descEn: 'Read the full Madinah Mushaf, tap any Ayah, or press and hold for audio playback.',
    descAr: 'اقرأ المصحف كاملاً، واضغط على أي آية، أو اضغط مطولاً لتشغيل التلاوة.',
    descOm: 'Mushafa guutuu dubbisi, Aayata tuqi ykn sagalee taphachiisuuf qabadhuu turi.',
    descAm: 'ሙሉውን ሙስሐፍ ያንብቡ፣ ማንኛውንም አያ ይንኩ ወይም ድምፅ ለማጫወት ተጭነው ይያዙ።',
    padding: 8,
    borderRadius: 16,
  },
  {
    id: 'community-nav',
    selector: '[data-tour="community-nav"]',
    titleEn: 'Ummah Community',
    titleAr: 'مجتمع الأمة',
    titleOm: 'Hawaasa Ummaa',
    titleAm: 'የኡማህ ማህበረሰብ',
    descEn: 'Share beneficial reminders, encourage fellow Muslims, and engage respectfully.',
    descAr: 'شارك الفوائد والتذكيرات الطيبة وتفاعل باحترام مع إخوانك في المجتمع.',
    descOm: 'Yaadachiisa gaarii qoodi, obboloota jajjabeessi, kabajaan hirmaadhu.',
    descAm: 'ጠቃሚ ማስታወሻዎችን ያጋሩ እና ከሙስሊም ወንድሞችና እህቶች ጋር ይገናኙ።',
    padding: 8,
    borderRadius: 16,
  },
  {
    id: 'profile-nav',
    selector: '[data-tour="profile-nav"]',
    titleEn: 'Profile, SAS & Referrals',
    titleAr: 'الملف الشخصي وSAS والإحالات',
    titleOm: 'Profaayilii, SAS & Afeerraa',
    titleAm: 'መገለጫ፣ SAS እና ግብዣ',
    descEn: 'Track your SAS progress, invite friends to earn +100 SAS, and manage app settings.',
    descAr: 'تابع نقاط SAS، وادعُ أصدقاءك لكسب +100 SAS، وتحكّم في إعدادات التطبيق.',
    descOm: 'Qabxii SAS kee hordofi, hiriyoota afeeruun +100 SAS argadhu, qindaa’ina to’adhu.',
    descAm: 'የSAS ነጥብዎን ይከታተሉ፣ ጓደኞችን በመጋበዝ +100 SAS ያግኙ፣ ቅንብሮችን ያስተካክሉ።',
    padding: 8,
    borderRadius: 16,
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
