import { createContext, useContext, useState, ReactNode } from "react";

type Lang = "en" | "ar";

interface Translations {
  // Nav
  home: string;
  quran: string;
  azkar: string;
  leaderboard: string;
  community: string;
  profile: string;
  // Home
  assalamuAlaikum: string;
  dailyStreak: string;
  days: string;
  sasPoints: string;
  totalSAS: string;
  prayerTimes: string;
  nextPrayer: string;
  quickActions: string;
  readQuran: string;
  quranGoal: string;
  dailyDhikr: string;
  rankings: string;
  dailyReminder: string;
  keepBuilding: string;
  away: string;
  // Quran
  quranReader: string;
  quranChallenge: string;
  reader: string;
  challenge: string;
  surah: string;
  page: string;
  juz: string;
  verses: string;
  searchSurah: string;
  back: string;
  daily: string;
  weekly: string;
  monthly: string;
  setGoal: string;
  goalSaved: string;
  progress: string;
  remaining: string;
  complete: string;
  target: string;
  readingGoal: string;
  readingUnit: string;
  dailyTarget: string;
  perDay: string;
  pages: string;
  undoLast: string;
  changeTarget: string;
  // Azkar
  morningAzkar: string;
  eveningAzkar: string;
  sleepAzkar: string;
  afterSalah: string;
  generalDua: string;
  tap: string;
  left: string;
  completed: string;
  comeBackTomorrow: string;
  independentCategories: string;
  repeatableDaily: string;
  step: string;
  duas: string;
  markComplete: string;
  // Leaderboard
  rank: string;
  points: string;
  streak: string;
  // Community
  shareWithCommunity: string;
  // Profile
  signIn: string;
  signOut: string;
  welcomeTo: string;
  signInToTrack: string;
  signInWithGoogle: string;
  referralCode: string;
  inviteFriends: string;
  shareInviteLink: string;
  sasForFriend: string;
  yourInviteLink: string;
  statistics: string;
  weeklyScore: string;
  totalScore: string;
  azkarStreak: string;
  quranStreak: string;
  totalStreakLabel: string;
  salahStreak: string;
  language: string;
  chooseLanguage: string;
  english: string;
  arabic: string;
  pts: string;
  loading: string;
  // Prayer names
  fajr: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  // Auth
  loginRequired: string;
  loginToAccess: string;
  addisAbaba: string;
}

const en: Translations = {
  home: "Home", quran: "Quran", azkar: "Azkar", leaderboard: "Leaderboard",
  community: "Community", profile: "Profile",
  assalamuAlaikum: "Assalamu Alaikum", dailyStreak: "Day Streak!",
  days: "days", sasPoints: "SAS Points", totalSAS: "Total SAS",
  prayerTimes: "Prayer Times", nextPrayer: "Next Prayer",
  quickActions: "Quick Actions", readQuran: "Read Quran",
  quranGoal: "Quran Goal", dailyDhikr: "Daily Dhikr", rankings: "Rankings",
  dailyReminder: "Daily Reminder", keepBuilding: "Keep building your Akhirah",
  away: "away",
  quranReader: "Quran Reader", quranChallenge: "Quran Challenge",
  reader: "Reader", challenge: "Challenge",
  surah: "Surah", page: "Page", juz: "Juz", verses: "verses",
  searchSurah: "Search surah...", back: "Back",
  daily: "Daily", weekly: "Weekly", monthly: "Monthly",
  setGoal: "Set Goal", goalSaved: "✓ Goal Saved!", progress: "Progress",
  remaining: "remaining", complete: "complete", target: "Target",
  readingGoal: "Reading Goal", readingUnit: "Reading Unit",
  dailyTarget: "Daily target needed", perDay: "per day",
  pages: "pages", undoLast: "Undo last", changeTarget: "Change target",
  morningAzkar: "Morning Azkar", eveningAzkar: "Evening Azkar",
  sleepAzkar: "Sleep Azkar", afterSalah: "After Salah",
  generalDua: "General Dua", tap: "Tap", left: "left",
  completed: "Completed", comeBackTomorrow: "Come back tomorrow to earn more SAS",
  independentCategories: "Each category is independent — complete any for reward",
  repeatableDaily: "Complete steps independently • Repeatable daily",
  step: "Step", duas: "duas", markComplete: "Mark All Complete",
  rank: "Rank", points: "points", streak: "streak",
  shareWithCommunity: "Share something with the community...",
  signIn: "Sign In", signOut: "Sign Out", welcomeTo: "Welcome to Ramadan Faith",
  signInToTrack: "Sign in to track your progress and compete with others",
  signInWithGoogle: "Sign in with Google",
  referralCode: "Referral Code", inviteFriends: "Invite Friends & Earn!",
  shareInviteLink: "Share Invite Link", sasForFriend: "30+ SAS Points for every friend who joins!",
  yourInviteLink: "Your invite link",
  statistics: "Statistics", weeklyScore: "Weekly Score", totalScore: "Total Score",
  azkarStreak: "Azkar Streak", quranStreak: "Quran Streak",
  totalStreakLabel: "Total Streak", salahStreak: "Salah Streak",
  language: "Language", chooseLanguage: "Choose your preferred language",
  english: "English", arabic: "Arabic", pts: "pts",
  loading: "Loading...",
  fajr: "Fajr", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha",
  loginRequired: "Login Required", loginToAccess: "Please sign in to access this feature",
  addisAbaba: "Addis Ababa",
};

const ar: Translations = {
  home: "الرئيسية", quran: "القرآن", azkar: "الأذكار", leaderboard: "المتصدرين",
  community: "المجتمع", profile: "الملف الشخصي",
  assalamuAlaikum: "السلام عليكم", dailyStreak: "يوم متواصل!",
  days: "يوم", sasPoints: "نقاط SAS", totalSAS: "إجمالي SAS",
  prayerTimes: "أوقات الصلاة", nextPrayer: "الصلاة القادمة",
  quickActions: "إجراءات سريعة", readQuran: "قراءة القرآن",
  quranGoal: "هدف القرآن", dailyDhikr: "الذكر اليومي", rankings: "الترتيب",
  dailyReminder: "تذكير يومي", keepBuilding: "واصل بناء آخرتك",
  away: "متبقي",
  quranReader: "القارئ", quranChallenge: "التحديات",
  reader: "القارئ", challenge: "التحديات",
  surah: "سورة", page: "صفحة", juz: "جزء", verses: "آيات",
  searchSurah: "ابحث عن سورة...", back: "رجوع",
  daily: "يومي", weekly: "أسبوعي", monthly: "شهري",
  setGoal: "تعيين الهدف", goalSaved: "✓ تم حفظ الهدف!", progress: "التقدم",
  remaining: "متبقي", complete: "مكتمل", target: "الهدف",
  readingGoal: "هدف القراءة", readingUnit: "وحدة القراءة",
  dailyTarget: "الهدف اليومي المطلوب", perDay: "يومياً",
  pages: "صفحات", undoLast: "تراجع", changeTarget: "تغيير الهدف",
  morningAzkar: "أذكار الصباح", eveningAzkar: "أذكار المساء",
  sleepAzkar: "أذكار النوم", afterSalah: "أذكار بعد الصلاة",
  generalDua: "الدعاء العام", tap: "اضغط", left: "متبقي",
  completed: "مكتمل", comeBackTomorrow: "عد غداً لكسب المزيد من النقاط",
  independentCategories: "كل فئة مستقلة — أكمل أي فئة للمكافأة",
  repeatableDaily: "أكمل الخطوات بشكل مستقل • قابل للتكرار يومياً",
  step: "خطوة", duas: "أدعية", markComplete: "إكمال الكل",
  rank: "المرتبة", points: "نقاط", streak: "تتابع",
  shareWithCommunity: "شارك شيئاً مع المجتمع...",
  signIn: "تسجيل الدخول", signOut: "تسجيل الخروج", welcomeTo: "مرحباً في رمضان إيمان",
  signInToTrack: "سجل الدخول لتتبع تقدمك والتنافس مع الآخرين",
  signInWithGoogle: "تسجيل الدخول بجوجل",
  referralCode: "رمز الإحالة", inviteFriends: "ادعُ أصدقاءك واكسب!",
  shareInviteLink: "مشاركة رابط الدعوة", sasForFriend: "30+ نقاط SAS لكل صديق ينضم!",
  yourInviteLink: "رابط الدعوة الخاص بك",
  statistics: "الإحصائيات", weeklyScore: "النتيجة الأسبوعية", totalScore: "النتيجة الإجمالية",
  azkarStreak: "تتابع الأذكار", quranStreak: "تتابع القرآن",
  totalStreakLabel: "إجمالي التتابع", salahStreak: "تتابع الصلاة",
  language: "اللغة", chooseLanguage: "اختر لغتك المفضلة",
  english: "English", arabic: "العربية", pts: "نقاط",
  loading: "جاري التحميل...",
  fajr: "الفجر", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء",
  loginRequired: "تسجيل الدخول مطلوب", loginToAccess: "يرجى تسجيل الدخول للوصول إلى هذه الميزة",
  addisAbaba: "أديس أبابا",
};

interface LangContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Translations;
  dir: "ltr" | "rtl";
}

const LanguageContext = createContext<LangContextType>({
  lang: "en", setLang: () => {}, t: en, dir: "ltr",
});

export const useLang = () => useContext(LanguageContext);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem("app-lang");
    return (saved === "ar" ? "ar" : "en") as Lang;
  });

  const handleSetLang = (l: Lang) => {
    setLang(l);
    localStorage.setItem("app-lang", l);
  };

  const t = lang === "ar" ? ar : en;
  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <LanguageContext.Provider value={{ lang, setLang: handleSetLang, t, dir }}>
      <div dir={dir}>{children}</div>
    </LanguageContext.Provider>
  );
}
