export type LessonSourceType = "quran" | "hadith" | "reference";

export interface LessonSource {
  type: LessonSourceType;
  label: string;
  reference: string;
  url?: string;
  arabic?: string;
  translation?: string;
  note?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface FivePillarsLesson {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  icon: "intro" | "shahadah" | "salah" | "zakah" | "sawm" | "hajj" | "review";
  objectives: string[];
  sections: LessonSection[];
  sources: LessonSource[];
  keyPoints: string[];
  quiz: QuizQuestion[];
}

export const FIVE_PILLARS_LESSONS: FivePillarsLesson[] = [
  {
    id: "introduction",
    order: 1,
    title: "Introduction to the Five Pillars",
    subtitle: "The foundation of Muslim practice",
    description: "Learn what the Five Pillars are and how they shape a Muslim's worship and daily life.",
    icon: "intro",
    objectives: [
      "Understand what the Five Pillars of Islam represent.",
      "Learn the Hadith of Ibn 'Umar about the pillars of Islam.",
      "Recognize how the pillars connect belief to daily worship.",
    ],
    sections: [
      {
        heading: "What are the Five Pillars?",
        paragraphs: [
          "The Five Pillars of Islam are the core acts of worship and practice that form the foundation of a Muslim's religious life. They are not the whole of Islam, but they are essential foundations upon which a Muslim builds faith, character, and obedience to Allah.",
          "These pillars connect inner belief with outward action: testimony of faith, prayer, charity, fasting, and pilgrimage. Each pillar has its own purpose, but together they nurture a balanced life of worship, discipline, and responsibility.",
        ],
      },
      {
        heading: "The Hadith of Ibn 'Umar",
        paragraphs: [
          "The Prophet Muhammad ﷺ described Islam as being built upon five pillars. This well-known narration provides the basic framework for this module.",
        ],
      },
      {
        heading: "The Pillars in Daily Life",
        paragraphs: [
          "The pillars guide a Muslim from belief to practice. Shahadah anchors faith, Salah structures the day around remembrance of Allah, Zakah purifies wealth and supports society, Sawm builds self-restraint and taqwa, and Hajj unites Muslims in worship when they are able.",
          "Learning the pillars is a starting point. Practicing them correctly and sincerely requires ongoing learning, guidance from qualified scholars, and attention to authentic sources.",
        ],
        bullets: [
          "Shahadah — testimony of faith",
          "Salah — five daily prayers",
          "Zakah — obligatory charity",
          "Sawm — fasting in Ramadan",
          "Hajj — pilgrimage to Makkah for those who are able",
        ],
      },
    ],
    sources: [
      {
        type: "hadith",
        label: "Hadith — Foundation of Islam",
        reference: "Sahih al-Bukhari 8; Sahih Muslim 16b",
        url: "https://sunnah.com/bukhari/2/1",
        arabic: "بُنِيَ الإِسْلاَمُ عَلَى خَمْسٍ: شَهَادَةِ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَأَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، وَإِقَامِ الصَّلاَةِ، وَإِيتَاءِ الزَّكَاةِ، وَالْحَجِّ، وَصَوْمِ رَمَضَانَ",
        translation: "Islam is built upon five: the testimony that there is no deity worthy of worship except Allah and that Muhammad is the Messenger of Allah, establishing prayer, giving Zakah, performing Hajj, and fasting Ramadan. (Translation meaning; see source for full wording and narration details.)",
        note: "Reported from Ibn 'Umar (may Allah be pleased with him). See also Sahih Muslim 16b.",
      },
      {
        type: "reference",
        label: "Supporting reference",
        reference: "Sahih Muslim 16b",
        url: "https://sunnah.com/muslim:16b",
        note: "Related narration in Sahih Muslim.",
      },
    ],
    keyPoints: [
      "The Five Pillars are foundational acts of worship in Islam.",
      "The Hadith of Ibn 'Umar is a primary reference for the five pillars.",
      "The pillars connect belief, worship, discipline, and social responsibility.",
    ],
    quiz: [
      {
        id: "intro-q1",
        question: "According to the Hadith of Ibn 'Umar, how many pillars is Islam built upon?",
        options: ["Three", "Five", "Seven", "Ten"],
        correctIndex: 1,
        explanation: "The Hadith of Ibn 'Umar in Sahih al-Bukhari and Sahih Muslim states that Islam is built upon five pillars.",
      },
      {
        id: "intro-q2",
        question: "Which of the following is NOT one of the Five Pillars?",
        options: ["Salah", "Zakah", "Reading Islamic history books", "Sawm"],
        correctIndex: 2,
        explanation: "Reading Islamic history books can be beneficial, but it is not one of the Five Pillars. The pillars are Shahadah, Salah, Zakah, Sawm, and Hajj.",
      },
      {
        id: "intro-q3",
        question: "What do the Five Pillars mainly represent?",
        options: ["Optional cultural traditions", "Foundational acts of worship and practice", "Only personal habits", "Only community events"],
        correctIndex: 1,
        explanation: "The Five Pillars are foundational acts of worship and practice that shape a Muslim's faith and daily life.",
      },
    ],
  },
  {
    id: "shahadah",
    order: 2,
    title: "Shahadah (الشهادتان)",
    subtitle: "The testimony of faith",
    description: "Understand the meaning of the testimony of faith, Tawhid, and affirming the prophethood of Muhammad ﷺ.",
    icon: "shahadah",
    objectives: [
      "Learn the meaning of the Shahadah.",
      "Understand Tawhid and rejecting worship of anything besides Allah.",
      "Understand what affirming Muhammad ﷺ as Allah's Messenger means.",
    ],
    sections: [
      {
        heading: "Meaning of the Shahadah",
        paragraphs: [
          "The Shahadah is the testimony that there is no deity worthy of worship except Allah, and that Muhammad ﷺ is the Messenger of Allah. It is the entry point into Islam and the foundation of a Muslim's belief.",
          "The Shahadah is not only words spoken by the tongue. It includes belief in the heart, affirmation, and living according to that testimony with sincerity.",
        ],
      },
      {
        heading: "La ilaha illa Allah — Tawhid",
        paragraphs: [
          "The first part of the Shahadah affirms Tawhid: Allah alone deserves worship. This means rejecting the worship of idols, people, objects, or any created thing, and directing worship sincerely to Allah.",
          "Tawhid shapes a Muslim's understanding of life, purpose, and accountability. It calls for sincerity in prayer, reliance, fear, hope, and love in the way that belongs to Allah alone.",
        ],
      },
      {
        heading: "Muhammadur Rasulullah ﷺ",
        paragraphs: [
          "The second part affirms that Muhammad ﷺ is the Messenger of Allah. This means believing in the message he brought, honoring him, obeying him in what he conveyed from Allah, and following his authentic guidance.",
          "Affirming prophethood is connected to worship: Muslims learn how to worship Allah through the revelation given to the Prophet Muhammad ﷺ, while remembering that worship is directed to Allah alone.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Allah's testimony of Tawhid",
        reference: "Qur'an 3:18",
        url: "https://quran.com/3/18",
        arabic: "شَهِدَ اللَّهُ أَنَّهُ لَا إِلَٰهَ إِلَّا هُوَ وَالْمَلَائِكَةُ وَأُولُو الْعِلْمِ قَائِمًا بِالْقِسْطِ ۚ لَا إِلَٰهَ إِلَّا هُوَ الْعَزِيزُ الْحَكِيمُ",
        translation: "Allah witnesses that there is no deity except Him, and [so do] the angels and those of knowledge — [that He is] maintaining [creation] in justice. There is no deity except Him, the Exalted in Might, the Wise. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Knowing Allah and His Messenger",
        reference: "Qur'an 47:19",
        url: "https://quran.com/47/19",
        arabic: "فَاعْلَمْ أَنَّهُ لَا إِلَٰهَ إِلَّا اللَّهُ وَاسْتَغْفِرْ لِذَنبِكَ وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ ۗ وَاللَّهُ يَعْلَمُ مُتَقَلَّبَكُمْ وَمَثْوَاكُمْ",
        translation: "So know, [O Muhammad], that there is no deity except Allah and ask forgiveness for your sin and for the believing men and believing women. And Allah knows of your movement and your resting place. (Saheeh International translation meaning)",
      },
    ],
    keyPoints: [
      "Shahadah affirms worship belongs to Allah alone and Muhammad ﷺ is His Messenger.",
      "Tawhid means directing worship sincerely to Allah alone.",
      "Belief should be reflected in sincerity, obedience, and practice.",
    ],
    quiz: [
      {
        id: "shahadah-q1",
        question: "What does the first part of the Shahadah affirm?",
        options: ["There are many deities", "No deity is worthy of worship except Allah", "Prayer is optional", "Charity is only for Ramadan"],
        correctIndex: 1,
        explanation: "The first part affirms Tawhid: no deity is worthy of worship except Allah alone.",
      },
      {
        id: "shahadah-q2",
        question: "What does affirming Muhammad ﷺ as the Messenger of Allah include?",
        options: ["Worshiping the Prophet", "Ignoring his teachings", "Believing in his message and following authentic guidance", "Only respecting him culturally"],
        correctIndex: 2,
        explanation: "Affirming prophethood includes believing in the message he brought and following his authentic guidance, while worship belongs to Allah alone.",
      },
      {
        id: "shahadah-q3",
        question: "Which Qur'an verse explicitly states Allah witnesses that there is no deity except Him?",
        options: ["Qur'an 3:18", "Qur'an 2:183", "Qur'an 9:60", "Qur'an 3:97"],
        correctIndex: 0,
        explanation: "Qur'an 3:18 contains Allah's testimony that there is no deity except Him.",
      },
    ],
  },
  {
    id: "salah",
    order: 3,
    title: "Salah (الصلاة)",
    subtitle: "The daily prayers",
    description: "Learn the meaning, importance, and basic structure of the five daily prayers.",
    icon: "salah",
    objectives: [
      "Understand the importance of Salah in Islam.",
      "Identify the five obligatory daily prayers.",
      "Learn the general role of purification and regular prayer.",
    ],
    sections: [
      {
        heading: "Meaning and Importance of Salah",
        paragraphs: [
          "Salah is the prescribed daily prayer performed by Muslims at specific times. It is a direct act of worship that connects the believer to Allah through recitation, humility, and remembrance.",
          "The Qur'an repeatedly commands establishing prayer. Salah is a pillar that shapes a Muslim's day, reminding them of Allah and their purpose.",
        ],
      },
      {
        heading: "The Five Daily Prayers",
        paragraphs: [
          "Muslims pray five obligatory prayers each day: Fajr, Dhuhr, Asr, Maghrib, and Isha. Each prayer has its appointed time, which helps structure the day around worship.",
          "Prayer times vary by location and season. Muslims should follow reliable local prayer schedules and qualified guidance for details.",
        ],
        bullets: ["Fajr (dawn)", "Dhuhr (midday)", "Asr (afternoon)", "Maghrib (sunset)", "Isha (night)"],
      },
      {
        heading: "Purification and Structure",
        paragraphs: [
          "Before Salah, Muslims perform purification, commonly Wudu (ablution), as taught in Islamic practice. Purification prepares the body and mind for standing before Allah.",
          "The general structure of Salah includes standing, recitation, bowing, prostration, and sitting, ending with Taslim. The exact details of movements and recitations are learned through authentic teachings and practical instruction; this lesson provides an introductory overview rather than a complete jurisprudence manual.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Establish prayer and give Zakah",
        reference: "Qur'an 2:43",
        url: "https://quran.com/2/43",
        arabic: "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ",
        translation: "And establish prayer and give Zakah and bow with those who bow [in worship and obedience]. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Prayer at fixed times",
        reference: "Qur'an 4:103",
        url: "https://quran.com/4/103",
        arabic: "إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا",
        translation: "Indeed, prayer has been decreed upon the believers a decree of specified times. (Saheeh International translation meaning)",
      },
      {
        type: "reference",
        label: "Hadith reference — Pillars of Islam",
        reference: "Sahih al-Bukhari 8; Sahih Muslim 16b",
        url: "https://sunnah.com/bukhari/2/1",
        note: "The Hadith of Ibn 'Umar includes establishing prayer as one of the five pillars.",
      },
    ],
    keyPoints: [
      "Salah is an obligatory daily pillar performed five times a day.",
      "Prayer times are fixed and structure the Muslim's day around worship.",
      "Purification and proper practice are important; detailed rulings should be learned from reliable sources.",
    ],
    quiz: [
      {
        id: "salah-q1",
        question: "How many obligatory daily prayers are there in Islam?",
        options: ["Three", "Four", "Five", "Seven"],
        correctIndex: 2,
        explanation: "Muslims perform five obligatory daily prayers: Fajr, Dhuhr, Asr, Maghrib, and Isha.",
      },
      {
        id: "salah-q2",
        question: "Which Qur'an verse states that prayer is decreed at specified times?",
        options: ["Qur'an 4:103", "Qur'an 2:183", "Qur'an 3:97", "Qur'an 9:60"],
        correctIndex: 0,
        explanation: "Qur'an 4:103 states that prayer has been decreed upon believers at specified times.",
      },
      {
        id: "salah-q3",
        question: "What is Wudu generally associated with before Salah?",
        options: ["Charity", "Purification", "Fasting", "Travel"],
        correctIndex: 1,
        explanation: "Wudu (ablution) is a form of purification performed before Salah, as taught in Islamic practice.",
      },
    ],
  },
  {
    id: "zakah",
    order: 4,
    title: "Zakah (الزكاة)",
    subtitle: "Obligatory charity and purification",
    description: "Learn the purpose of Zakah, how it differs from Sadaqah, and its social responsibility in Islam.",
    icon: "zakah",
    objectives: [
      "Understand the meaning and purpose of Zakah.",
      "Distinguish Zakah from voluntary Sadaqah.",
      "Learn the general categories of Zakah recipients mentioned in the Qur'an.",
    ],
    sections: [
      {
        heading: "Meaning and Purpose",
        paragraphs: [
          "Zakah is an obligatory form of charity for eligible Muslims. It purifies wealth, reminds believers that blessings come from Allah, and supports those in need.",
          "Zakah is both a spiritual act of worship and a social responsibility. It helps reduce hardship and strengthens compassion within the community.",
        ],
      },
      {
        heading: "Zakah and Sadaqah",
        paragraphs: [
          "Zakah is obligatory when specific conditions are met. Sadaqah is voluntary charity and can be given at any time, in many forms, including money, help, or kindness.",
          "This lesson provides general education only. Detailed Zakah calculations depend on the type of wealth, nisab, timing, debts, and recognized jurisprudential rules. For personal Zakah calculations, consult qualified scholars or reliable local guidance.",
        ],
      },
      {
        heading: "Eligible Recipients",
        paragraphs: [
          "The Qur'an describes categories of people eligible to receive Zakah. These categories guide the proper distribution of Zakah funds.",
          "Understanding these categories helps Muslims appreciate the social purpose of Zakah: supporting the poor, needy, and other legitimate causes defined by Islamic teaching.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Command to establish prayer and give Zakah",
        reference: "Qur'an 2:43",
        url: "https://quran.com/2/43",
        arabic: "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ",
        translation: "And establish prayer and give Zakah and bow with those who bow [in worship and obedience]. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Zakah recipients",
        reference: "Qur'an 9:60",
        url: "https://quran.com/9/60",
        arabic: "إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ ۖ فَرِيضَةً مِّنَ اللَّهِ ۗ وَاللَّهُ عَلِيمٌ حَكِيمٌ",
        translation: "Zakah expenditures are only for the poor and for the needy and for those employed to collect [Zakah] and for bringing hearts together and for freeing captives and for those in debt and for the cause of Allah and for the [stranded] traveler - an obligation [imposed] by Allah. And Allah is Knowing and Wise. (Saheeh International translation meaning)",
      },
    ],
    keyPoints: [
      "Zakah is obligatory charity for eligible Muslims; Sadaqah is voluntary.",
      "Zakah purifies wealth and supports social welfare.",
      "Detailed Zakah calculations require qualified guidance and depend on specific conditions.",
    ],
    quiz: [
      {
        id: "zakah-q1",
        question: "What is a key difference between Zakah and Sadaqah?",
        options: ["Zakah is obligatory when conditions are met; Sadaqah is voluntary", "Sadaqah is always obligatory; Zakah is optional", "They are exactly the same", "Zakah is only words"],
        correctIndex: 0,
        explanation: "Zakah is obligatory for eligible Muslims under specific conditions, while Sadaqah is voluntary charity.",
      },
      {
        id: "zakah-q2",
        question: "Which Qur'an verse lists categories of Zakah recipients?",
        options: ["Qur'an 2:183", "Qur'an 9:60", "Qur'an 3:18", "Qur'an 47:19"],
        correctIndex: 1,
        explanation: "Qur'an 9:60 describes categories eligible to receive Zakah.",
      },
      {
        id: "zakah-q3",
        question: "How should detailed personal Zakah calculations be handled?",
        options: ["Guess based on any website", "Use one universal percentage for all wealth without conditions", "Consult qualified scholars/reliable guidance based on wealth type and rules", "Ignore all conditions"],
        correctIndex: 2,
        explanation: "Zakah calculations depend on wealth type, nisab, timing, and jurisprudential rules; personal cases should be handled with qualified guidance.",
      },
    ],
  },
  {
    id: "sawm",
    order: 5,
    title: "Sawm (الصيام)",
    subtitle: "Fasting in Ramadan",
    description: "Learn the meaning, purpose, and key practices of fasting during Ramadan.",
    icon: "sawm",
    objectives: [
      "Understand the meaning and purpose of fasting in Ramadan.",
      "Learn about Suhoor, Iftar, and the daily fasting period.",
      "Recognize taqwa, patience, and self-discipline as goals of fasting.",
    ],
    sections: [
      {
        heading: "Meaning of Sawm",
        paragraphs: [
          "Sawm is fasting, especially the obligatory fasting during the month of Ramadan. Muslims abstain from food, drink, and other specified things from dawn until sunset, following Islamic guidance.",
          "Fasting is an act of worship that combines obedience, self-control, and spiritual reflection.",
        ],
      },
      {
        heading: "Purpose: Taqwa",
        paragraphs: [
          "The Qur'an explains that fasting was prescribed so that believers may attain taqwa — God-consciousness and mindful obedience to Allah. Fasting trains the heart and behavior, not only the appetite.",
          "Ramadan is also a time of increased Qur'an recitation, prayer, charity, and good character.",
        ],
      },
      {
        heading: "Suhoor, Iftar, and Daily Practice",
        paragraphs: [
          "Suhoor is the pre-dawn meal before fasting begins. Iftar is the meal to break the fast at sunset. The daily fast lasts from dawn (Fajr time) until sunset (Maghrib time), according to local time.",
          "Islam also provides exemptions and specific rulings for certain situations. These matters can be detailed and depend on individual circumstances; consult qualified scholars for personal guidance.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Fasting prescribed for taqwa",
        reference: "Qur'an 2:183",
        url: "https://quran.com/2/183",
        arabic: "يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ",
        translation: "O you who have believed, decreed upon you is fasting as it was decreed upon those before you that you may become righteous. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Ramadan and fasting guidance",
        reference: "Qur'an 2:185",
        url: "https://quran.com/2/185",
        arabic: "شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ وَبَيِّنَاتٍ مِّنَ الْهُدَىٰ وَالْفُرْقَانِ ۚ فَمَن شَهِدَ مِنكُمُ الشَّهْرَ فَلْيَصُمْهُ...",
        translation: "The month of Ramadan [is that] in which was revealed the Qur'an, a guidance for the people and clear proofs of guidance and criterion. So whoever sights [the new moon of] the month, let him fast it... (Saheeh International translation meaning; see full verse at source)",
        note: "The full passage 2:183-187 covers fasting, Ramadan, and related guidance; read the complete verses at the source.",
      },
      {
        type: "quran",
        label: "Qur'an — Complete fasting passage",
        reference: "Qur'an 2:183-187",
        url: "https://quran.com/2/183-187",
        note: "Read the full passage for the complete context, including the timing of the fast and related guidance.",
      },
    ],
    keyPoints: [
      "Fasting in Ramadan is an obligatory pillar for Muslims who are required to fast.",
      "The Qur'an states fasting was prescribed to cultivate taqwa.",
      "Detailed exemption and makeup rulings depend on individual circumstances and qualified guidance.",
    ],
    quiz: [
      {
        id: "sawm-q1",
        question: "According to Qur'an 2:183, what is one purpose of fasting?",
        options: ["To become famous", "To attain taqwa (righteousness/God-consciousness)", "To avoid all worship", "To travel more"],
        correctIndex: 1,
        explanation: "Qur'an 2:183 states that fasting was prescribed so that you may become righteous (taqwa).",
      },
      {
        id: "sawm-q2",
        question: "When does the daily Ramadan fast generally last?",
        options: ["From noon to midnight", "From dawn to sunset", "Only during prayer times", "For 24 hours"],
        correctIndex: 1,
        explanation: "The daily fast is generally from dawn (Fajr) until sunset (Maghrib), according to local time and Islamic guidance.",
      },
      {
        id: "sawm-q3",
        question: "How should detailed fasting exemptions or makeup rulings be approached?",
        options: ["Assume the same rule applies to everyone without context", "Ignore authentic guidance", "Learn carefully and consult qualified scholars for personal circumstances", "Make up rules"],
        correctIndex: 2,
        explanation: "Fasting rulings can depend on individual circumstances; personal situations should be handled with qualified scholarly guidance.",
      },
    ],
  },
  {
    id: "hajj",
    order: 6,
    title: "Hajj (الحج)",
    subtitle: "Pilgrimage to Makkah",
    description: "Learn the meaning, significance, and major rites of Hajj as an introductory overview.",
    icon: "hajj",
    objectives: [
      "Understand the significance of Hajj and who it is obligatory for.",
      "Recognize the major rites of Hajj at a high level.",
      "Understand the difference between Hajj and Umrah.",
    ],
    sections: [
      {
        heading: "Meaning and Obligation",
        paragraphs: [
          "Hajj is the pilgrimage to the Sacred House in Makkah. It is a pillar of Islam for those who are physically and financially able to perform it, as stated in the Qur'an.",
          "Hajj is performed at a specific time in the Islamic lunar calendar and includes acts of worship carried out in and around Makkah.",
        ],
      },
      {
        heading: "Major Rites (Introductory Overview)",
        paragraphs: [
          "Hajj includes major rites such as entering the state of Ihram, performing Tawaf around the Ka'bah, Sa'i between Safa and Marwah, standing at Arafah, and other prescribed acts. The sequence, conditions, and detailed rulings are learned through reliable Hajj guidance.",
          "This module provides a high-level overview. Pilgrims should learn detailed rites from qualified teachers and trusted Hajj resources before performing Hajj.",
        ],
        bullets: ["Ihram — sacred state and intention", "Tawaf — circumambulation of the Ka'bah", "Sa'i — walking between Safa and Marwah", "Arafah — central day of Hajj worship"],
      },
      {
        heading: "Hajj and Umrah",
        paragraphs: [
          "Hajj and Umrah are both pilgrimages to Makkah, but they differ. Hajj has specific dates and required rites, while Umrah can be performed at other times and has a shorter set of rites.",
          "Both are acts of worship that require sincerity, knowledge, and proper guidance. Detailed differences and rulings should be learned from reliable scholarly sources.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Obligation of Hajj",
        reference: "Qur'an 3:97",
        url: "https://quran.com/3/97",
        arabic: "...وَلِلَّهِ عَلَى النَّاسِ حِجُّ الْبَيْتِ مَنِ اسْتَطَاعَ إِلَيْهِ سَبِيلًا ۚ وَمَن كَفَرَ فَإِنَّ اللَّهَ غَنِيٌّ عَنِ الْعَالَمِينَ",
        translation: "...And [due] to Allah from the people is a pilgrimage to the House - for whoever is able to find thereto a way. But whoever disbelieves - then indeed, Allah is free from need of the worlds. (Saheeh International translation meaning; see full verse at source)",
        note: "The verse also mentions clear signs including the standing place of Ibrahim; read the full verse at the source.",
      },
      {
        type: "quran",
        label: "Qur'an — Hajj rites and guidance",
        reference: "Qur'an 2:196-203",
        url: "https://quran.com/2/196-203",
        note: "This passage includes guidance related to Hajj and Umrah. Read with reliable explanation for detailed understanding.",
      },
    ],
    keyPoints: [
      "Hajj is obligatory for those who are able, as stated in Qur'an 3:97.",
      "Hajj includes major rites such as Ihram, Tawaf, Sa'i, and Arafah.",
      "Hajj and Umrah differ in timing and rites; detailed rulings require qualified guidance.",
    ],
    quiz: [
      {
        id: "hajj-q1",
        question: "According to Qur'an 3:97, Hajj is due upon whom?",
        options: ["Everyone regardless of ability", "Those who are able to find a way", "Only scholars", "Only people living in Makkah"],
        correctIndex: 1,
        explanation: "Qur'an 3:97 states that pilgrimage to the House is due to Allah from those who are able to find a way.",
      },
      {
        id: "hajj-q2",
        question: "Which of these is a major rite associated with Hajj?",
        options: ["Tawaf around the Ka'bah", "Daily fasting in Ramadan", "Zakah calculation", "Fajr prayer only"],
        correctIndex: 0,
        explanation: "Tawaf around the Ka'bah is one of the major rites associated with Hajj and Umrah.",
      },
      {
        id: "hajj-q3",
        question: "How are Hajj and Umrah best described in this introductory lesson?",
        options: ["Exactly identical in all details", "Both pilgrimages to Makkah with different timing/rites", "Neither is an act of worship", "Umrah replaces Hajj for everyone"],
        correctIndex: 1,
        explanation: "Both are pilgrimages to Makkah, but Hajj has specific dates and required rites, while Umrah has a shorter set of rites and different timing.",
      },
    ],
  },
  {
    id: "review",
    order: 7,
    title: "Review and Reflection",
    subtitle: "Bringing the pillars together",
    description: "Review the Five Pillars and reflect on how they shape everyday Muslim life.",
    icon: "review",
    objectives: [
      "Review the key meaning of each pillar.",
      "Understand how the pillars work together in daily life.",
      "Reflect on practical next steps for learning and practice.",
    ],
    sections: [
      {
        heading: "Review of the Five Pillars",
        paragraphs: [
          "The Five Pillars provide a foundation for Muslim worship and life. Shahadah establishes faith in Allah and His Messenger ﷺ. Salah structures daily remembrance. Zakah purifies wealth and supports society. Sawm in Ramadan cultivates taqwa and discipline. Hajj unites Muslims in pilgrimage for those who are able.",
          "Each pillar has depth and detailed rulings. This module is an introductory foundation; continue learning with authentic sources and qualified teachers.",
        ],
      },
      {
        heading: "Living the Pillars",
        paragraphs: [
          "The pillars are not isolated tasks. They shape character, priorities, and relationships. A Muslim strives to be sincere in belief, consistent in prayer, compassionate in charity, disciplined in fasting, and hopeful in answering Allah's call to Hajj when able.",
          "Reflection helps turn knowledge into action. Ask yourself where you can improve with sincerity, consistency, and good guidance.",
        ],
        bullets: [
          "Which pillar do I understand best, and which needs more learning?",
          "How can I make Salah more consistent and mindful?",
          "How can I practice generosity and responsibility in my wealth?",
          "What habits can I build in Ramadan and beyond?",
        ],
      },
    ],
    sources: [
      {
        type: "hadith",
        label: "Hadith — Foundation of Islam",
        reference: "Sahih al-Bukhari 8; Sahih Muslim 16b",
        url: "https://sunnah.com/bukhari/2/1",
        note: "The Hadith of Ibn 'Umar summarizes the five pillars.",
      },
      {
        type: "quran",
        label: "Qur'an — Selected references from this module",
        reference: "Qur'an 3:18; 47:19; 2:43; 4:103; 9:60; 2:183-187; 3:97",
        note: "Review the verses in their context and consult reliable tafsir for deeper understanding.",
      },
    ],
    keyPoints: [
      "The Five Pillars work together to shape belief, worship, and character.",
      "Introductory learning should be followed by authentic, detailed study.",
      "Reflection and consistent practice help strengthen understanding.",
    ],
    quiz: [
      {
        id: "review-q1",
        question: "Which pillar is most directly connected to obligatory fasting in Ramadan?",
        options: ["Shahadah", "Salah", "Sawm", "Hajj"],
        correctIndex: 2,
        explanation: "Sawm is the pillar of fasting, including the obligatory fasting in Ramadan.",
      },
      {
        id: "review-q2",
        question: "Which statement best describes the Five Pillars?",
        options: ["They replace all other Islamic teachings", "They are foundational practices that work together in a Muslim's life", "They are only cultural customs", "They are only for scholars"],
        correctIndex: 1,
        explanation: "The Five Pillars are foundational practices, but they are not the whole of Islam; they work together in a Muslim's life of faith and worship.",
      },
      {
        id: "review-q3",
        question: "What is a responsible next step after this introductory module?",
        options: ["Invent personal rulings", "Rely on unverified quotes", "Continue learning from authentic sources and qualified guidance", "Stop learning"],
        correctIndex: 2,
        explanation: "This module is introductory. Continuing with authentic sources and qualified guidance is a responsible next step.",
      },
    ],
  },
];