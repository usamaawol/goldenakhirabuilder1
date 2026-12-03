export interface Dua {
  id: string;
  category: string;
  title: string;
  titleAr: string;
  arabic: string;
  transliteration?: string;
  translation: string;
  translationAr?: string;
  translationOm?: string;
  reference: string;
  isQuranic: boolean;
}

export const DUA_CATEGORIES = [
  { id: 'morning-evening', en: 'Morning & Evening', ar: 'الصباح والمساء' },
  { id: 'protection', en: 'Protection', ar: 'الحماية والوقاية' },
  { id: 'forgiveness', en: 'Forgiveness', ar: 'الاستغفار والتوبة' },
  { id: 'daily-life', en: 'Daily Life', ar: 'الحياة اليومية' },
  { id: 'travel', en: 'Travel', ar: 'السفر' },
  { id: 'gratitude', en: 'Gratitude', ar: 'الشكر' },
  { id: 'distress', en: 'Distress & Anxiety', ar: 'الكرب والقلق' },
  { id: 'quranic', en: 'Quranic Duas', ar: 'أدعية قرآنية' },
];

export const DUA_LIBRARY: Dua[] = [
  {
    id: 'quran-1',
    category: 'quranic',
    title: 'Guidance and Mercy',
    titleAr: 'طلب الهداية والرحمة',
    arabic: 'رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
    translation: 'Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.',
    translationAr: 'ربنا آتنا من لدنك رحمة وهيئ لنا من أمرنا رشدا',
    reference: 'Surah Al-Kahf [18:10]',
    isQuranic: true
  },
  {
    id: 'quran-2',
    category: 'quranic',
    title: 'Patience and Victory',
    titleAr: 'طلب الصبر والنصر',
    arabic: 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    translation: 'Our Lord, pour upon us patience and plant firmly our feet and give us victory over the disbelieving people.',
    translationAr: 'ربنا أفرغ علينا صبرا وثبت أقدامنا وانصرنا على القوم الكافرين',
    reference: 'Surah Al-Baqarah [2:250]',
    isQuranic: true
  },
  {
    id: 'hadith-1',
    category: 'protection',
    title: 'Protection from Evil',
    titleAr: 'الاستعاذة من الشر',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    translation: 'I seek refuge in the perfect words of Allah from the evil of what He has created.',
    translationAr: 'أعوذ بكلمات الله التامات من شر ما خلق',
    reference: 'Muslim',
    isQuranic: false
  },
  {
    id: 'hadith-2',
    category: 'forgiveness',
    title: 'Sayyid al-Istighfar',
    titleAr: 'سيد الاستغفار',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ',
    translation: 'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil, which I have committed. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for verily none can forgive sin except You.',
    translationAr: 'اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء لك بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت',
    reference: 'Bukhari',
    isQuranic: false
  },
  {
    id: 'travel-1',
    category: 'travel',
    title: 'Dua for Travel',
    titleAr: 'دعاء السفر',
    arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ',
    translation: 'Glory is to Him Who has subjected this to us, and we could never have it by our efforts. And surely, to our Lord we are returning.',
    translationAr: 'سبحان الذي سخر لنا هذا وما كنا له مقرنين وإنا إلى ربنا لمنقلبون',
    reference: 'Surah Az-Zukhruf [43:13-14]',
    isQuranic: true
  }
];
