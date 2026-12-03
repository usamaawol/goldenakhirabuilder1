import type { IslamicLesson, LearningTrack, LearningUnit } from "./islamicLearningTypes";

// NOTE: Educational summaries are AI-assisted drafts based on referenced sources.
// All religious content requires qualified scholarly review before authoritative use.
// Do not treat explanations as fatwa or universally agreed scholarly positions.

export const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: "aqidah",
    order: 1,
    title: "Aqidah",
    titleAr: "العقيدة",
    description: "Foundational Islamic beliefs: Tawhid, faith in Allah, angels, books, messengers, the Last Day, and divine decree.",
    icon: "aqidah",
    unitIds: ["aqidah-intro", "aqidah-tawhid", "aqidah-iman"],
  },
  {
    id: "quran-guidance",
    order: 2,
    title: "Qur'an and Its Guidance",
    titleAr: "القرآن الكريم وهدايته",
    description: "Develop a meaningful relationship with the Qur'an through revelation, study etiquette, reflection, and introductory Tafsir.",
    icon: "quran",
    unitIds: ["quran-intro", "quran-approach", "quran-reflection"],
  },
  {
    id: "fiqh-worship",
    order: 3,
    title: "Islamic Worship and Fiqh",
    titleAr: "العبادات والفقه",
    description: "Foundational understanding of worship: purification, prayer, fasting, Zakah, and Hajj/Umrah, with care for jurisprudential differences.",
    icon: "fiqh",
    unitIds: ["fiqh-intro", "fiqh-taharah", "fiqh-salah"],
  },
  {
    id: "seerah",
    order: 4,
    title: "Seerah",
    titleAr: "السيرة النبوية",
    description: "A reliable, introductory study of the life and mission of Prophet Muhammad (peace be upon him), with careful distinction of established reports.",
    icon: "seerah",
    unitIds: ["seerah-early", "seerah-madinah", "seerah-legacy"],
  },
  {
    id: "akhlaq",
    order: 5,
    title: "Islamic Manners and Character",
    titleAr: "الأخلاق والآداب",
    description: "Practical character development: sincerity, truthfulness, patience, gratitude, respect, and good conduct.",
    icon: "akhlaq",
    unitIds: ["akhlaq-inner", "akhlaq-social", "akhlaq-speech"],
  },
];

export const LEARNING_UNITS: LearningUnit[] = [
  // Aqidah
  { id: "aqidah-intro", trackId: "aqidah", order: 1, title: "Introduction to Aqidah", titleAr: "مقدمة في العقيدة", description: "What Aqidah means and why sound belief matters.", lessonIds: ["aqidah-meaning", "aqidah-knowledge"] },
  { id: "aqidah-tawhid", trackId: "aqidah", order: 2, title: "Tawhid and Worship", titleAr: "التوحيد والعبادة", description: "Worshipping Allah alone and understanding Tawhid.", lessonIds: ["aqidah-tawhid-foundation"] },
  { id: "aqidah-iman", trackId: "aqidah", order: 3, title: "Pillars of Faith", titleAr: "أركان الإيمان", description: "An introductory overview of the six articles of faith.", lessonIds: ["aqidah-six-articles"] },
  // Qur'an
  { id: "quran-intro", trackId: "quran-guidance", order: 1, title: "Introduction to the Qur'an", titleAr: "مقدمة في القرآن الكريم", description: "What the Qur'an is and how it was revealed.", lessonIds: ["quran-revelation"] },
  { id: "quran-approach", trackId: "quran-guidance", order: 2, title: "Approaching Qur'an Study", titleAr: "كيف نتعامل مع القرآن", description: "Etiquette, seeking knowledge, and reliable understanding.", lessonIds: ["quran-etiquette", "quran-tafsir-intro"] },
  { id: "quran-reflection", trackId: "quran-guidance", order: 3, title: "Reflection and Application", titleAr: "التدبر والتطبيق", description: "Reflecting on the Qur'an and applying its guidance.", lessonIds: ["quran-reflection-lesson"] },
  // Fiqh
  { id: "fiqh-intro", trackId: "fiqh-worship", order: 1, title: "Introduction to Fiqh", titleAr: "مقدمة في الفقه", description: "Understanding worship and jurisprudential differences responsibly.", lessonIds: ["fiqh-understanding"] },
  { id: "fiqh-taharah", trackId: "fiqh-worship", order: 2, title: "Purification", titleAr: "الطهارة", description: "Foundational concepts of Taharah and Wudu.", lessonIds: ["fiqh-taharah-wudu"] },
  { id: "fiqh-salah", trackId: "fiqh-worship", order: 3, title: "Salah Foundations", titleAr: "أسس الصلاة", description: "Foundational understanding of prayer and its place in worship.", lessonIds: ["fiqh-salah-foundations"] },
  // Seerah
  { id: "seerah-early", trackId: "seerah", order: 1, title: "Early Life and Revelation", titleAr: "الحياة المبكرة والوحي", description: "The Prophet's early life and beginning of revelation.", lessonIds: ["seerah-beginning"] },
  { id: "seerah-madinah", trackId: "seerah", order: 2, title: "Madinah and Community", titleAr: "المدينة والمجتمع", description: "Migration and establishment of the Muslim community.", lessonIds: ["seerah-hijrah"] },
  { id: "seerah-legacy", trackId: "seerah", order: 3, title: "Legacy and Lessons", titleAr: "الإرث والعبر", description: "Major lessons from the Prophet's mission and character.", lessonIds: ["seerah-character-legacy"] },
  // Akhlaq
  { id: "akhlaq-inner", trackId: "akhlaq", order: 1, title: "Inner Character", titleAr: "الأخلاق الباطنة", description: "Sincerity, patience, and gratitude.", lessonIds: ["akhlaq-ikhlas-sabr"] },
  { id: "akhlaq-social", trackId: "akhlaq", order: 2, title: "Social Conduct", titleAr: "الأخلاق الاجتماعية", description: "Truthfulness, trustworthiness, and good treatment of others.", lessonIds: ["akhlaq-truth-trust"] },
  { id: "akhlaq-speech", trackId: "akhlaq", order: 3, title: "Speech and Mercy", titleAr: "الكلام والرحمة", description: "Avoiding harmful speech and practicing mercy.", lessonIds: ["akhlaq-speech-mercy"] },
];

export const ISLAMIC_LESSONS: IslamicLesson[] = [
  // ===== AQIDAH =====
  {
    id: "aqidah-meaning",
    trackId: "aqidah",
    unitId: "aqidah-intro",
    order: 1,
    title: "What Is Aqidah?",
    titleAr: "ما هي العقيدة؟",
    description: "An introduction to Islamic belief and why seeking sound knowledge matters.",
    level: "foundations",
    objectives: [
      "Understand Aqidah as the foundation of Islamic belief.",
      "Recognize the importance of learning from reliable sources.",
      "Appreciate that knowledge should be pursued carefully and responsibly.",
    ],
    sections: [
      {
        heading: "Meaning of Aqidah",
        paragraphs: [
          "Aqidah refers to the beliefs a Muslim holds with certainty about Allah, faith, and the unseen matters taught by the Qur'an and authentic Sunnah. It is the foundation upon which worship and actions are built.",
          "Learning Aqidah should be done carefully, using authentic sources and qualified teaching. This module provides an introductory overview and does not replace detailed scholarly study.",
        ],
      },
      {
        heading: "Seeking Knowledge Responsibly",
        paragraphs: [
          "Islam encourages seeking knowledge, but it also warns against speaking without knowledge. Muslims should learn beliefs from the Qur'an, authentic Sunnah, and reliable scholarly explanations.",
          "When encountering complex theological issues, it is responsible to consult qualified scholars and avoid making definitive claims beyond one's knowledge.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Do not pursue what you have no knowledge of",
        reference: "Qur'an 17:36",
        url: "https://quran.com/17/36",
        arabic: "وَلَا تَقْفُ مَا لَيْسَ لَكَ بِهِ عِلْمٌ ۚ إِنَّ السَّمْعَ وَالْبَصَرَ وَالْفُؤَادَ كُلُّ أُولَٰئِكَ كَانَ عَنْهُ مَسْئُولًا",
        translation: "And do not pursue that of which you have no knowledge. Indeed, the hearing, the sight and the heart - about all those [one] will be questioned. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Ask the people of knowledge",
        reference: "Qur'an 16:43",
        url: "https://quran.com/16/43",
        arabic: "وَمَا أَرْسَلْنَا مِن قَبْلِكَ إِلَّا رِجَالًا نُّوحِي إِلَيْهِمْ ۚ فَاسْأَلُوا أَهْلَ الذِّكْرِ إِن كُنتُمْ لَا تَعْلَمُونَ",
        translation: "And We sent not before you except men to whom We revealed [Our message]. So ask the people of the message if you do not know. (Saheeh International translation meaning)",
        note: "This verse is in the context of previous messengers. Use it responsibly and not as an unrestricted proof for every issue without proper scholarly context.",
      },
      {
        type: "hadith",
        label: "Hadith — Seeking knowledge",
        reference: "Sahih Muslim 2699a",
        url: "https://sunnah.com/muslim:2699a",
        note: "Reports the virtue of seeking knowledge and gathering for Qur'an study. See full narration at source.",
      },
    ],
    keyTakeaways: [
      "Aqidah is the foundation of belief and worship in Islam.",
      "Knowledge should be sought from authentic sources with humility.",
      "Do not make claims about religion without knowledge.",
    ],
    practicalApplication: [
      "Learn core beliefs from the Qur'an and authentic Sunnah.",
      "Ask qualified scholars when you encounter unclear or complex issues.",
      "Avoid sharing religious claims without verifying their source.",
    ],
    furtherReading: [
      { label: "Qur'an 20:114 - Asking Allah for increase in knowledge", reference: "Qur'an 20:114", url: "https://quran.com/20/114" },
    ],
  },
  {
    id: "aqidah-knowledge",
    trackId: "aqidah",
    unitId: "aqidah-intro",
    order: 2,
    title: "Seeking Knowledge in Islam",
    titleAr: "طلب العلم في الإسلام",
    description: "The virtue of learning and understanding the religion responsibly.",
    level: "foundations",
    objectives: [
      "Recognize the virtue of seeking knowledge in Islam.",
      "Understand the importance of understanding, not just memorization.",
      "Learn the etiquette of asking Allah for beneficial knowledge.",
    ],
    sections: [
      {
        heading: "Virtue of Knowledge",
        paragraphs: [
          "Islam places great value on knowledge that brings a person closer to Allah and helps them worship correctly. Learning the basics of belief, worship, and character is a key part of a Muslim's life.",
          "Seeking knowledge should be paired with humility, sincerity, and action. Knowledge is not for showing off, but for understanding and practicing the religion properly.",
        ],
      },
      {
        heading: "Asking Allah for Knowledge",
        paragraphs: [
          "The Qur'an teaches believers to ask Allah for increase in knowledge. This supplication reflects humility and dependence on Allah for understanding.",
          "Beneficial knowledge leads to better worship, better character, and responsible behavior toward others.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Supplication for increase in knowledge",
        reference: "Qur'an 20:114",
        url: "https://quran.com/20/114",
        arabic: "وَقُل رَّبِّ زِدْنِي عِلْمًا",
        translation: "And say, \"My Lord, increase me in knowledge.\" (Saheeh International translation meaning)",
      },
      {
        type: "hadith",
        label: "Hadith — Understanding the religion",
        reference: "Sahih al-Bukhari 71",
        url: "https://sunnah.com/bukhari:71",
        note: "Reports the virtue of understanding the religion. See full narration and context at source.",
      },
      {
        type: "hadith",
        label: "Hadith — Ease on the path to knowledge",
        reference: "Sahih Muslim 2699a",
        url: "https://sunnah.com/muslim:2699a",
        note: "Includes the virtue of seeking knowledge and gathering to recite/study the Qur'an. Refer to the full hadith text at source.",
      },
    ],
    keyTakeaways: [
      "Seeking beneficial knowledge is highly valued in Islam.",
      "Knowledge should lead to understanding, sincerity, and good action.",
      "Ask Allah to increase you in beneficial knowledge.",
    ],
    practicalApplication: [
      "Make the du'a 'Rabbi zidni ilma' regularly.",
      "Study consistently in small, manageable steps.",
      "Verify religious information before acting on or sharing it.",
    ],
  },
  {
    id: "aqidah-tawhid-foundation",
    trackId: "aqidah",
    unitId: "aqidah-tawhid",
    order: 1,
    title: "Tawhid: Worshipping Allah Alone",
    titleAr: "التوحيد: عبادة الله وحده",
    description: "The core Islamic belief in Allah's oneness and exclusive right to worship.",
    level: "foundations",
    objectives: [
      "Understand the basic meaning of Tawhid.",
      "Recognize that worship belongs to Allah alone.",
      "Avoid oversimplified or unqualified claims about complex theological matters.",
    ],
    sections: [
      {
        heading: "What Is Tawhid?",
        paragraphs: [
          "Tawhid is the Islamic belief in the oneness of Allah. It includes affirming Allah's unique Lordship, His right to be worshipped alone, and His perfect names and attributes as taught in authentic sources.",
          "Tawhid is central to Islam. It shapes how a Muslim prays, hopes, fears, trusts, and lives. Worship in Islam is directed to Allah alone.",
        ],
      },
      {
        heading: "A Careful Approach",
        paragraphs: [
          "The details of Aqidah have been discussed by recognized scholars throughout Islamic history. This lesson presents foundational principles clearly and avoids unnecessary sectarian argument.",
          "Where recognized scholarly differences exist in detailed issues, students should learn them from qualified teachers with proper context and evidence.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Allah alone deserves worship",
        reference: "Qur'an 3:18",
        url: "https://quran.com/3/18",
        arabic: "شَهِدَ اللَّهُ أَنَّهُ لَا إِلَٰهَ إِلَّا هُوَ...",
        translation: "Allah witnesses that there is no deity except Him... (Saheeh International translation meaning; see full verse at source)",
        note: "Read the full verse for complete wording and context.",
      },
      {
        type: "quran",
        label: "Qur'an — Worship Allah and avoid Taghut",
        reference: "Qur'an 16:36",
        url: "https://quran.com/16/36",
        arabic: "وَلَقَدْ بَعَثْنَا فِي كُلِّ أُمَّةٍ رَّسُولًا أَنِ اعْبُدُوا اللَّهَ وَاجْتَنِبُوا الطَّاغُوتَ...",
        translation: "And We certainly sent into every nation a messenger, [saying], \"Worship Allah and avoid Taghut.\"... (Saheeh International translation meaning; see full verse at source)",
      },
    ],
    keyTakeaways: [
      "Tawhid is the foundation of Islamic belief.",
      "All worship belongs to Allah alone.",
      "Complex theological details should be studied with qualified guidance.",
    ],
    practicalApplication: [
      "Direct prayers and acts of worship to Allah alone.",
      "Learn the meaning of La ilaha illa Allah beyond memorization.",
      "Be careful and respectful when discussing detailed Aqidah issues.",
    ],
  },
  {
    id: "aqidah-six-articles",
    trackId: "aqidah",
    unitId: "aqidah-iman",
    order: 1,
    title: "The Six Articles of Faith",
    titleAr: "أركان الإيمان الستة",
    description: "An introductory overview of belief in Allah, angels, books, messengers, Last Day, and divine decree.",
    level: "foundations",
    objectives: [
      "Identify the six articles of faith.",
      "Understand their role in a Muslim's belief.",
      "Recognize this as an introductory overview requiring further study.",
    ],
    sections: [
      {
        heading: "Core Articles of Faith",
        paragraphs: [
          "Muslims believe in Allah, His angels, His revealed books, His messengers, the Last Day, and divine decree (Qadar), both its good and difficult aspects, as taught by authentic Islamic sources.",
          "These articles of faith shape a Muslim's worldview: accountability before Allah, trust in His wisdom, and respect for revelation and prophethood.",
        ],
        bullets: [
          "Belief in Allah",
          "Belief in Angels",
          "Belief in Revealed Books",
          "Belief in Messengers",
          "Belief in the Last Day",
          "Belief in Divine Decree (Qadar)",
        ],
      },
      {
        heading: "Learning with Balance",
        paragraphs: [
          "This lesson is foundational. Each article of faith has detailed teachings in the Qur'an and Sunnah. Students should continue learning through reliable sources and qualified instruction.",
          "Avoid simplistic statements about complex matters such as Qadar. Islamic teaching affirms Allah's knowledge, will, and justice while also affirming human responsibility as explained in authentic sources.",
        ],
      },
    ],
    sources: [
      {
        type: "hadith",
        label: "Hadith — Jibril asking about Iman",
        reference: "Sahih Muslim 8a",
        url: "https://sunnah.com/muslim:8a",
        note: "The Hadith of Jibril includes the well-known description of Iman, Islam, and Ihsan. Read the full narration at source.",
      },
      {
        type: "quran",
        label: "Qur'an — Righteousness and belief",
        reference: "Qur'an 2:177",
        url: "https://quran.com/2/177",
        note: "This verse mentions key elements of faith and righteous action. Read the full verse at source for complete context.",
      },
    ],
    keyTakeaways: [
      "The six articles of faith are core to Islamic belief.",
      "Belief influences worship, character, and accountability.",
      "Detailed topics like Qadar require careful, qualified study.",
    ],
    practicalApplication: [
      "Review the six articles of faith regularly.",
      "Study one article at a time using reliable sources.",
      "Let belief in accountability improve your daily choices.",
    ],
  },
  // ===== QURAN =====
  {
    id: "quran-revelation",
    trackId: "quran-guidance",
    unitId: "quran-intro",
    order: 1,
    title: "The Qur'an: Revelation and Preservation",
    titleAr: "القرآن: الوحي والحفظ",
    description: "An introductory lesson on the Qur'an as Allah's revelation and its preservation.",
    level: "foundations",
    objectives: [
      "Understand what the Qur'an is in Islamic belief.",
      "Learn the importance of approaching the Qur'an with reverence.",
      "Recognize the need for reliable sources when studying Qur'anic topics.",
    ],
    sections: [
      {
        heading: "The Qur'an in Islam",
        paragraphs: [
          "Muslims believe the Qur'an is the word of Allah revealed to Prophet Muhammad (peace be upon him). It is recited in worship, memorized, studied, and reflected upon by Muslims around the world.",
          "The Qur'an is a source of guidance. Approaching it requires reverence, sincerity, and a desire to understand and practice its message.",
        ],
      },
      {
        heading: "Preservation and Care",
        paragraphs: [
          "The Qur'an has been preserved through memorization and writing, and Muslims treat it with great care and respect. Learning about its transmission and preservation is an important field of Islamic scholarship.",
          "This lesson is introductory. Detailed historical and scholarly discussions should be studied through reliable academic and scholarly works.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Revelation in Ramadan",
        reference: "Qur'an 2:185",
        url: "https://quran.com/2/185",
        arabic: "شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ...",
        translation: "The month of Ramadan [is that] in which was revealed the Qur'an, a guidance for the people... (Saheeh International translation meaning; see full verse at source)",
      },
      {
        type: "quran",
        label: "Qur'an — Allah's protection of the Reminder",
        reference: "Qur'an 15:9",
        url: "https://quran.com/15/9",
        arabic: "إِنَّا نَحْنُ نَزَّلْنَا الذِّكْرَ وَإِنَّا لَهُ لَحَافِظُونَ",
        translation: "Indeed, it is We who sent down the Qur'an and indeed, We will be its guardian. (Saheeh International translation meaning)",
      },
    ],
    keyTakeaways: [
      "The Qur'an is Allah's revealed guidance for humanity.",
      "Muslims approach the Qur'an with reverence, study, and reflection.",
      "Detailed historical discussions should be learned from reliable sources.",
    ],
    practicalApplication: [
      "Set a regular time for Qur'an recitation and reflection.",
      "Use a reliable translation alongside Arabic recitation if needed.",
      "Ask qualified teachers about verses you find difficult to understand.",
    ],
  },
  {
    id: "quran-etiquette",
    trackId: "quran-guidance",
    unitId: "quran-approach",
    order: 1,
    title: "Etiquette of Approaching the Qur'an",
    titleAr: "آداب التعامل مع القرآن",
    description: "How to approach Qur'an recitation and study with respect, sincerity, and understanding.",
    level: "foundations",
    objectives: [
      "Learn respectful etiquette when engaging with the Qur'an.",
      "Understand the value of listening attentively and reflecting.",
      "Recognize the importance of learning from qualified teachers.",
    ],
    sections: [
      {
        heading: "Respect and Sincerity",
        paragraphs: [
          "Approaching the Qur'an begins with sincerity: seeking Allah's guidance, not status or argument. Muslims treat the Qur'an with respect in recitation, handling, and discussion.",
          "Etiquette includes being attentive, avoiding distractions where possible, and approaching the Qur'an with humility and a desire to learn.",
        ],
      },
      {
        heading: "Learning with Understanding",
        paragraphs: [
          "Recitation is deeply rewarding, and understanding is also important. Muslims benefit from reading reliable translations and tafsir explanations by recognized scholars.",
          "If you do not understand a verse, seek knowledge from reliable sources. The Qur'an encourages asking people of knowledge in the appropriate context.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Listen attentively when Qur'an is recited",
        reference: "Qur'an 7:204",
        url: "https://quran.com/7/204",
        arabic: "وَإِذَا قُرِئَ الْقُرْآنُ فَاسْتَمِعُوا لَهُ وَأَنصِتُوا لَعَلَّكُمْ تُرْحَمُونَ",
        translation: "So when the Qur'an is recited, then listen to it and pay attention that you may receive mercy. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Ask people of knowledge (contextual)",
        reference: "Qur'an 16:43",
        url: "https://quran.com/16/43",
        note: "This verse is in the context of previous messengers; it supports the general principle of seeking knowledge from qualified people, but should be used with proper context.",
      },
    ],
    keyTakeaways: [
      "Approach the Qur'an with sincerity, respect, and attention.",
      "Understanding the Qur'an requires reliable learning, not guessing.",
      "Qualified teachers and trusted tafsir resources are valuable.",
    ],
    practicalApplication: [
      "Reduce distractions during Qur'an recitation.",
      "Keep a note of verses you want to understand better.",
      "Use trusted sources and ask qualified teachers for clarification.",
    ],
  },
  {
    id: "quran-tafsir-intro",
    trackId: "quran-guidance",
    unitId: "quran-approach",
    order: 2,
    title: "Introduction to Tafsir",
    titleAr: "مقدمة في التفسير",
    description: "What Tafsir is and why reliable scholarly explanation matters.",
    level: "understanding",
    objectives: [
      "Understand the basic purpose of Tafsir.",
      "Learn why Qur'anic verses should be understood in context.",
      "Avoid relying on unverified or fabricated explanations.",
    ],
    sections: [
      {
        heading: "What Is Tafsir?",
        paragraphs: [
          "Tafsir is the scholarly explanation of the Qur'an. It helps readers understand the meaning, context, language, and application of verses. Tafsir draws on the Qur'an, authentic Sunnah, Arabic language, and scholarly understanding.",
          "Not every explanation found online is reliable. Students should use recognized tafsir works and qualified teachers, especially for complex or sensitive verses.",
        ],
      },
      {
        heading: "Context and Caution",
        paragraphs: [
          "Verses should be read in context. A phrase removed from its passage can be misunderstood. Responsible Qur'an study includes looking at surrounding verses, authentic narrations, and recognized scholarly explanation.",
          "This app provides introductory educational summaries. It does not replace detailed tafsir study or qualified scholarly guidance.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Reflecting on the Qur'an",
        reference: "Qur'an 47:24",
        url: "https://quran.com/47/24",
        arabic: "أَفَلَا يَتَدَبَّرُونَ الْقُرْآنَ أَمْ عَلَىٰ قُلُوبٍ أَقْفَالُهَا",
        translation: "Then do they not reflect upon the Qur'an, or are there locks upon [their] hearts? (Saheeh International translation meaning)",
      },
      {
        type: "reference",
        label: "Educational caution",
        reference: "Methodological note",
        note: "Use recognized Tafsir works and qualified scholars. Do not attribute an interpretation to a scholar without verifying the source.",
      },
    ],
    keyTakeaways: [
      "Tafsir helps explain the Qur'an with context and scholarly care.",
      "Context matters; avoid isolated or unverified interpretations.",
      "Use recognized sources and qualified teachers for deeper study.",
    ],
    practicalApplication: [
      "When reading a verse, read the surrounding verses too.",
      "Check tafsir explanations against recognized sources.",
      "Avoid sharing interpretations you cannot verify.",
    ],
  },
  {
    id: "quran-reflection-lesson",
    trackId: "quran-guidance",
    unitId: "quran-reflection",
    order: 1,
    title: "Reflection and Practical Application",
    titleAr: "التدبر والعمل بالقرآن",
    description: "Moving from recitation to reflection and responsible action.",
    level: "understanding",
    objectives: [
      "Understand the importance of reflecting on the Qur'an.",
      "Connect Qur'anic guidance to daily life responsibly.",
      "Recognize the limits of personal interpretation without knowledge.",
    ],
    sections: [
      {
        heading: "Tadabbur: Reflection",
        paragraphs: [
          "Reflection (tadabbur) means thoughtfully considering the Qur'an's meanings, lessons, and guidance. It involves reading carefully, asking questions, and seeking reliable understanding.",
          "Reflection should lead to positive action: better worship, better character, and avoiding wrongdoing. It should not lead to unsupported claims or personal rulings.",
        ],
      },
      {
        heading: "Applying Guidance",
        paragraphs: [
          "The Qur'an guides believers in faith, worship, ethics, and community life. Practical application begins with clear, established teachings and grows with knowledge.",
          "When a verse relates to legal or complex matters, consult reliable tafsir and qualified scholars before drawing conclusions.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — A blessed Book to reflect upon",
        reference: "Qur'an 38:29",
        url: "https://quran.com/38/29",
        arabic: "كِتَابٌ أَنزَلْنَاهُ إِلَيْكَ مُبَارَكٌ لِّيَدَّبَّرُوا آيَاتِهِ وَلِيَتَذَكَّرَ أُولُو الْأَلْبَابِ",
        translation: "[This is] a blessed Book which We have revealed to you, [O Muhammad], that they might reflect upon its verses and that those of understanding would be reminded. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Ask for knowledge when unsure",
        reference: "Qur'an 17:36",
        url: "https://quran.com/17/36",
        note: "Reinforces the principle of not pursuing claims without knowledge.",
      },
    ],
    keyTakeaways: [
      "Reflection is a key purpose of Qur'an recitation.",
      "Application should be based on clear understanding and reliable sources.",
      "Complex matters require qualified scholarly guidance.",
    ],
    practicalApplication: [
      "After reciting, write one practical lesson you learned.",
      "Apply one clear teaching consistently before moving to complex topics.",
      "Use existing Quran reader features to build a regular recitation habit.",
    ],
  },
  // ===== FIQH =====
  {
    id: "fiqh-understanding",
    trackId: "fiqh-worship",
    unitId: "fiqh-intro",
    order: 1,
    title: "Understanding Fiqh and Worship",
    titleAr: "فهم الفقه والعبادة",
    description: "A responsible introduction to Islamic jurisprudence and worship.",
    level: "foundations",
    objectives: [
      "Understand what Fiqh means in general terms.",
      "Recognize that recognized schools of jurisprudence may differ.",
      "Learn to approach rulings responsibly without issuing personal fatwas.",
    ],
    sections: [
      {
        heading: "What Is Fiqh?",
        paragraphs: [
          "Fiqh is the understanding of Islamic practical rulings derived from the Qur'an, Sunnah, and other recognized sources of Islamic jurisprudence. It covers worship, transactions, family matters, and other areas of life.",
          "This module provides introductory educational information only. It is not a fatwa service and should not be used for personal legal rulings.",
        ],
      },
      {
        heading: "Respecting Scholarly Differences",
        paragraphs: [
          "Recognized scholars and schools of jurisprudence may differ in some rulings. These differences can arise from evidence, methodology, or context. Students should learn differences with respect and avoid presenting one opinion as the only valid view unless the matter is clearly established.",
          "When in doubt about a personal matter, consult a qualified local scholar who understands your circumstances.",
        ],
      },
    ],
    sources: [
      {
        type: "hadith",
        label: "Hadith — Understanding the religion",
        reference: "Sahih al-Bukhari 71",
        url: "https://sunnah.com/bukhari:71",
        note: "Highlights the virtue of understanding the religion; use as a general encouragement for learning, not as proof for specific fiqh rulings.",
      },
      {
        type: "quran",
        label: "Qur'an — Ask people of knowledge",
        reference: "Qur'an 16:43",
        url: "https://quran.com/16/43",
        note: "Contextual verse supporting seeking knowledge from qualified people; use responsibly.",
      },
      {
        type: "reference",
        label: "Educational framework reference",
        reference: "IIFA Resolution No. 138 (4/15)",
        url: "https://iifa-aifi.org/wp-content/uploads/2021/12/Resolutions-Recommendations-of-the-IIFA-Official-Edition-Oct-2021.pdf",
        note: "Educational curriculum framework reference, not a source of religious rulings.",
      },
    ],
    keyTakeaways: [
      "Fiqh deals with practical Islamic rulings derived from recognized sources.",
      "Recognized scholarly differences exist and should be handled respectfully.",
      "Educational content is not a substitute for personal scholarly guidance.",
    ],
    practicalApplication: [
      "Learn foundational rulings from reliable local teachers.",
      "Ask about the evidence and school/context when learning a ruling.",
      "Avoid giving personal fatwas based on limited knowledge.",
    ],
  },
  {
    id: "fiqh-taharah-wudu",
    trackId: "fiqh-worship",
    unitId: "fiqh-taharah",
    order: 1,
    title: "Taharah and Wudu: Foundations",
    titleAr: "الطهارة والوضوء: الأسس",
    description: "An introductory overview of purification and Wudu before prayer.",
    level: "foundations",
    objectives: [
      "Understand the importance of purification in worship.",
      "Learn the general place of Wudu in Salah.",
      "Recognize that detailed rulings vary and require reliable instruction.",
    ],
    sections: [
      {
        heading: "Purification in Islam",
        paragraphs: [
          "Taharah (purification) is an important part of Islamic worship. It includes physical cleanliness and specific forms of ritual purification taught by the Prophet (peace be upon him).",
          "Before Salah, Muslims commonly perform Wudu (ablution). The exact steps and rulings are learned from authentic teachings and practical instruction. This lesson provides a high-level overview.",
        ],
      },
      {
        heading: "Learning Practical Rulings Carefully",
        paragraphs: [
          "Details of purification can involve jurisprudential differences, such as specific conditions or actions. Students should learn from reliable scholars and avoid treating simplified summaries as complete rulings.",
          "When unsure about a personal situation, seek qualified guidance rather than relying on assumptions.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Preparation for prayer",
        reference: "Qur'an 5:6",
        url: "https://quran.com/5/6",
        arabic: "يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا قُمْتُمْ إِلَى الصَّلَاةِ فَاغْسِلُوا وُجُوهَكُمْ...",
        translation: "O you who have believed, when you rise to [perform] prayer, wash your faces... (Saheeh International translation meaning; see full verse at source)",
        note: "Read the full verse at source; practical details are taught through Sunnah and scholarly explanation.",
      },
      {
        type: "hadith",
        label: "Hadith — Purification is half of faith",
        reference: "Sahih Muslim 223",
        url: "https://sunnah.com/muslim:223",
        arabic: "الطُّهُورُ شَطْرُ الإِيمَانِ",
        translation: "Purification is half of faith.",
        note: "Establishes the high status of purification in Islam. Read the full narration and scholarly explanation at source.",
      },
    ],
    keyTakeaways: [
      "Purification is essential preparation for Salah.",
      "Wudu has specific teachings that should be learned carefully.",
      "Detailed rulings require reliable scholarly instruction.",
    ],
    practicalApplication: [
      "Learn Wudu step-by-step from a qualified teacher or trusted resource.",
      "Keep purification supplies accessible for prayer times.",
      "Ask about personal cases rather than guessing rulings.",
    ],
  },
  {
    id: "fiqh-salah-foundations",
    trackId: "fiqh-worship",
    unitId: "fiqh-salah",
    order: 1,
    title: "Salah: Foundational Understanding",
    titleAr: "الصلاة: فهم تأسيسي",
    description: "The place of Salah in Islam and a careful introductory overview.",
    level: "foundations",
    objectives: [
      "Understand Salah as a core act of worship.",
      "Recognize the five daily prayers and their fixed times.",
      "Connect this lesson to the existing Five Pillars module without duplication.",
    ],
    sections: [
      {
        heading: "Salah as Worship",
        paragraphs: [
          "Salah is the daily prayer commanded by Allah and practiced by Muslims throughout the day. It is a direct connection between the servant and Allah, involving recitation, humility, and remembrance.",
          "This track gives a foundational fiqh-oriented overview. For the Five Pillars module's dedicated Salah lesson, use the existing Five Pillars learning path; this lesson complements it by placing Salah in the broader context of worship and learning.",
        ],
      },
      {
        heading: "Fixed Times and Consistency",
        paragraphs: [
          "The five daily prayers are performed at appointed times. Consistency in Salah supports spiritual discipline and mindfulness throughout daily life.",
          "Detailed rulings about prayer conditions, invalidators, and specific cases should be learned through qualified instruction and recognized jurisprudential sources.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Prayer at fixed times",
        reference: "Qur'an 4:103",
        url: "https://quran.com/4/103",
        arabic: "إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا",
        translation: "Indeed, prayer has been decreed upon the believers a decree of specified times. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Establish prayer",
        reference: "Qur'an 2:43",
        url: "https://quran.com/2/43",
        note: "Commands establishing prayer and giving Zakah; see full verse at source.",
      },
    ],
    keyTakeaways: [
      "Salah is a central daily act of worship in Islam.",
      "Prayer times are fixed and require consistency.",
      "Detailed fiqh cases should be learned from qualified scholars.",
    ],
    practicalApplication: [
      "Use prayer time reminders and build consistency.",
      "Review the Five Pillars Salah lesson for the introductory pillar overview.",
      "Learn detailed prayer rulings from a trusted local teacher.",
    ],
    furtherReading: [
      { label: "Five Pillars module: Salah lesson", reference: "Existing module /five-pillars" },
    ],
  },
  // ===== SEERAH =====
  {
    id: "seerah-beginning",
    trackId: "seerah",
    unitId: "seerah-early",
    order: 1,
    title: "Early Life and Beginning of Revelation",
    titleAr: "الحياة المبكرة وبداية الوحي",
    description: "An introductory look at the Prophet's early life and the beginning of revelation.",
    level: "foundations",
    objectives: [
      "Learn an introductory overview of the Prophet's early life and mission.",
      "Understand the significance of the beginning of revelation.",
      "Handle Seerah reports carefully and avoid unverified claims.",
    ],
    sections: [
      {
        heading: "A Trustworthy Messenger",
        paragraphs: [
          "Prophet Muhammad (peace be upon him) was known in Makkah for trustworthiness and good character before prophethood. Muslims study his life to learn guidance, mercy, patience, and devotion to Allah.",
          "Seerah study should rely on reliable sources. Some reports have strong authentication, while others are weak or disputed. This lesson gives a high-level overview and avoids presenting uncertain details as established facts.",
        ],
      },
      {
        heading: "The Beginning of Revelation",
        paragraphs: [
          "The revelation of the Qur'an began when the Prophet (peace be upon him) received revelation in the cave of Hira. This marked the start of his mission to call people to worship Allah alone.",
          "The early period of revelation emphasized faith, character, patience, and perseverance under hardship. Detailed chronological reports should be studied through reliable Seerah works.",
        ],
      },
    ],
    sources: [
      {
        type: "hadith",
        label: "Hadith — Beginning of revelation",
        reference: "Sahih al-Bukhari 3; Sahih Muslim 160a",
        url: "https://sunnah.com/bukhari:3",
        note: "The narration of Aisha (may Allah be pleased with her) describes the beginning of revelation. See also Sahih Muslim 160a.",
      },
      {
        type: "quran",
        label: "Qur'an — Read in the name of your Lord",
        reference: "Qur'an 96:1-5",
        url: "https://quran.com/96/1-5",
        arabic: "اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ",
        translation: "Recite in the name of your Lord who created... (Saheeh International translation meaning; see full passage at source)",
      },
    ],
    keyTakeaways: [
      "The Prophet's character before and after prophethood is central to Seerah.",
      "The beginning of revelation marked the start of the Islamic mission.",
      "Seerah reports should be handled with care and reliable sourcing.",
    ],
    practicalApplication: [
      "Study Seerah from reliable books and teachers.",
      "Reflect on the Prophet's patience and sincerity.",
      "Avoid sharing dramatic Seerah stories without checking authenticity.",
    ],
  },
  {
    id: "seerah-hijrah",
    trackId: "seerah",
    unitId: "seerah-madinah",
    order: 1,
    title: "Hijrah and the Madinan Community",
    titleAr: "الهجرة والمجتمع المدني",
    description: "The migration to Madinah and the establishment of a Muslim community.",
    level: "understanding",
    objectives: [
      "Understand the significance of Hijrah in Islamic history.",
      "Learn how the early Muslim community was established in Madinah.",
      "Recognize lessons of patience, planning, and community responsibility.",
    ],
    sections: [
      {
        heading: "The Hijrah",
        paragraphs: [
          "The Hijrah was the migration of the Prophet (peace be upon him) and his companions from Makkah to Madinah. It was a major turning point that allowed the Muslim community to practice and organize more openly.",
          "The Hijrah teaches trust in Allah, careful planning, sacrifice, and solidarity among believers. Historical details should be studied through reliable Seerah sources.",
        ],
      },
      {
        heading: "Building Community",
        paragraphs: [
          "In Madinah, the Prophet (peace be upon him) established bonds of brotherhood, worship, and community responsibility. The community faced challenges but was guided by revelation and prophetic leadership.",
          "Lessons from this period include cooperation, justice, mercy, and commitment to faith under changing circumstances.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Those who emigrated and supported",
        reference: "Qur'an 9:100",
        url: "https://quran.com/9/100",
        arabic: "وَالسَّابِقُونَ الْأَوَّلُونَ مِنَ الْمُهَاجِرِينَ وَالْأَنصَارِ...",
        translation: "And the first forerunners [in the faith] among the Muhajireen and the Ansar... (Saheeh International translation meaning; see full verse at source)",
      },
      {
        type: "reference",
        label: "Seerah study caution",
        reference: "Methodological note",
        note: "Use reliable Seerah sources and distinguish established reports from disputed or weak narrations. Do not invent dates or incidents.",
      },
    ],
    keyTakeaways: [
      "Hijrah was a turning point in Islamic history.",
      "The Madinan community was built on faith, brotherhood, and responsibility.",
      "Seerah lessons should be drawn from reliable reports.",
    ],
    practicalApplication: [
      "Value community support and cooperation in faith.",
      "Learn from the Prophet's patience and leadership.",
      "Check historical claims before sharing them.",
    ],
  },
  {
    id: "seerah-character-legacy",
    trackId: "seerah",
    unitId: "seerah-legacy",
    order: 1,
    title: "The Prophet's Character and Legacy",
    titleAr: "خلق النبي صلى الله عليه وسلم وإرثه",
    description: "Lessons from the Prophet's character, mercy, and final message.",
    level: "understanding",
    objectives: [
      "Reflect on key character lessons from the Prophet's life.",
      "Understand the importance of following his authentic example.",
      "Avoid unsupported claims about historical details.",
    ],
    sections: [
      {
        heading: "A Model of Character",
        paragraphs: [
          "The Prophet Muhammad (peace be upon him) is the example for Muslims in worship, character, patience, mercy, and justice. Studying his life should increase love for him and commitment to following his authentic teachings.",
          "His legacy includes the Qur'an he conveyed, the Sunnah he taught, and the community he established by Allah's permission. Muslims follow him as Allah's Messenger, while worship belongs to Allah alone.",
        ],
      },
      {
        heading: "Learning with Authenticity",
        paragraphs: [
          "Not every story attributed to the Prophet (peace be upon him) is authentic. Responsible Seerah study checks sources, narrations, and scholarly evaluation.",
          "This lesson is an introduction. For detailed events such as major battles, treaties, and the Farewell Pilgrimage, consult reliable Seerah and Hadith sources.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Excellent example in the Messenger",
        reference: "Qur'an 33:21",
        url: "https://quran.com/33/21",
        arabic: "لَّقَدْ كَانَ لَكُمْ فِي رَسُولِ اللَّهِ أُسْوَةٌ حَسَنَةٌ...",
        translation: "There has certainly been for you in the Messenger of Allah an excellent pattern... (Saheeh International translation meaning; see full verse at source)",
      },
      {
        type: "quran",
        label: "Qur'an — Sent as mercy",
        reference: "Qur'an 21:107",
        url: "https://quran.com/21/107",
        arabic: "وَمَا أَرْسَلْنَاكَ إِلَّا رَحْمَةً لِّلْعَالَمِينَ",
        translation: "And We have not sent you, [O Muhammad], except as a mercy to the worlds. (Saheeh International translation meaning)",
      },
    ],
    keyTakeaways: [
      "The Prophet's life provides practical lessons in faith and character.",
      "Following the Prophet means following authentic teachings with sincerity.",
      "Historical claims should be verified through reliable sources.",
    ],
    practicalApplication: [
      "Choose one Sunnah-inspired character practice to improve this week.",
      "Study Seerah through reliable books and qualified teachers.",
      "Verify quotes attributed to the Prophet (peace be upon him) before sharing.",
    ],
  },
  // ===== AKHLAQ =====
  {
    id: "akhlaq-ikhlas-sabr",
    trackId: "akhlaq",
    unitId: "akhlaq-inner",
    order: 1,
    title: "Sincerity and Patience",
    titleAr: "الإخلاص والصبر",
    description: "Building inner character through sincerity to Allah and patience in trials.",
    level: "foundations",
    objectives: [
      "Understand sincerity (Ikhlas) in worship and action.",
      "Understand patience (Sabr) as a core Islamic virtue.",
      "Apply these virtues in practical daily situations.",
    ],
    sections: [
      {
        heading: "Ikhlas: Sincerity",
        paragraphs: [
          "Ikhlas means sincerity — doing actions for Allah's sake, not for showing off or seeking praise. It is essential for acts of worship to be accepted and meaningful.",
          "Sincerity requires checking intentions, avoiding pride, and remembering that Allah knows what is in the hearts.",
        ],
      },
      {
        heading: "Sabr: Patience",
        paragraphs: [
          "Sabr includes patience in obeying Allah, patience in avoiding sin, and patience during hardship. It is not passive despair; it is steadfastness with trust in Allah.",
          "Patience is developed through practice, prayer, remembrance of Allah, and understanding that trials are part of life.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Sincerity in worship",
        reference: "Qur'an 98:5",
        url: "https://quran.com/98/5",
        arabic: "وَمَا أُمِرُوا إِلَّا لِيَعْبُدُوا اللَّهَ مُخْلِصِينَ لَهُ الدِّينَ...",
        translation: "And they were not commanded except to worship Allah, [being] sincere to Him in religion... (Saheeh International translation meaning; see full verse at source)",
      },
      {
        type: "quran",
        label: "Qur'an — Allah is with the patient",
        reference: "Qur'an 2:153",
        url: "https://quran.com/2/153",
        arabic: "يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ",
        translation: "O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient. (Saheeh International translation meaning)",
      },
    ],
    keyTakeaways: [
      "Sincerity makes worship meaningful and directed to Allah.",
      "Patience includes perseverance in obedience, restraint, and hardship.",
      "Inner character is built through consistent practice.",
    ],
    practicalApplication: [
      "Before an act of worship, renew your intention for Allah.",
      "When facing difficulty, pause, make du'a, and respond with patience.",
      "Track one character goal weekly, such as patience in speech.",
    ],
  },
  {
    id: "akhlaq-truth-trust",
    trackId: "akhlaq",
    unitId: "akhlaq-social",
    order: 1,
    title: "Truthfulness and Trustworthiness",
    titleAr: "الصدق والأمانة",
    description: "Essential social virtues in Islamic character.",
    level: "foundations",
    objectives: [
      "Understand the importance of truthfulness in Islam.",
      "Recognize trustworthiness as a religious and social responsibility.",
      "Apply honest and trustworthy behavior in daily interactions.",
    ],
    sections: [
      {
        heading: "Truthfulness",
        paragraphs: [
          "Truthfulness is a core Islamic value. Muslims are encouraged to speak truthfully, fulfill promises, and avoid deception. Honesty builds trust and protects communities from harm.",
          "Being truthful also means being careful not to spread unverified information, especially in religious matters.",
        ],
      },
      {
        heading: "Trustworthiness",
        paragraphs: [
          "Trustworthiness (Amanah) includes safeguarding what others entrust to you: property, responsibilities, secrets, and duties. It also includes being reliable in work and relationships.",
          "A Muslim's character should reflect integrity in both public and private life.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Be with the truthful",
        reference: "Qur'an 9:119",
        url: "https://quran.com/9/119",
        arabic: "يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَكُونُوا مَعَ الصَّادِقِينَ",
        translation: "O you who have believed, fear Allah and be with those who are true. (Saheeh International translation meaning)",
      },
      {
        type: "quran",
        label: "Qur'an — Render trusts to whom they are due",
        reference: "Qur'an 4:58",
        url: "https://quran.com/4/58",
        arabic: "إِنَّ اللَّهَ يَأْمُرُكُمْ أَن تُؤَدُّوا الْأَمَانَاتِ إِلَىٰ أَهْلِهَا...",
        translation: "Indeed, Allah commands you to render trusts to whom they are due... (Saheeh International translation meaning; see full verse at source)",
      },
    ],
    keyTakeaways: [
      "Truthfulness is essential to Islamic character.",
      "Trustworthiness covers responsibilities, property, and commitments.",
      "Integrity should be consistent in private and public life.",
    ],
    practicalApplication: [
      "Verify information before sharing it.",
      "Fulfill promises and deadlines as an act of amanah.",
      "Admit mistakes honestly and correct them.",
    ],
  },
  {
    id: "akhlaq-speech-mercy",
    trackId: "akhlaq",
    unitId: "akhlaq-speech",
    order: 1,
    title: "Good Speech and Mercy",
    titleAr: "حسن الكلام والرحمة",
    description: "Avoiding harmful speech and practicing mercy in daily life.",
    level: "foundations",
    objectives: [
      "Understand the importance of responsible speech in Islam.",
      "Recognize the harm of backbiting and hurtful words.",
      "Practice mercy and kindness in daily interactions.",
    ],
    sections: [
      {
        heading: "Responsible Speech",
        paragraphs: [
          "Speech has great impact. Islam teaches believers to speak good, remain truthful, and avoid words that harm others. This includes avoiding backbiting, slander, mockery, and careless accusations.",
          "Before speaking, a Muslim should consider whether words are true, necessary, and respectful. Silence can be better than harmful speech.",
        ],
      },
      {
        heading: "Mercy and Compassion",
        paragraphs: [
          "Mercy is a central Islamic value. The Prophet (peace be upon him) was sent as a mercy, and Muslims are encouraged to show compassion to family, neighbors, community members, and all creation in appropriate ways.",
          "Mercy does not mean ignoring justice or truth. It means acting with kindness, fairness, and wisdom.",
        ],
      },
    ],
    sources: [
      {
        type: "quran",
        label: "Qur'an — Speak good to people",
        reference: "Qur'an 2:83",
        url: "https://quran.com/2/83",
        note: "Includes the command to speak to people good words; read the full verse at source for context.",
      },
      {
        type: "quran",
        label: "Qur'an — Avoid suspicion and backbiting",
        reference: "Qur'an 49:12",
        url: "https://quran.com/49/12",
        arabic: "يَا أَيُّهَا الَّذِينَ آمَنُوا اجْتَنِبُوا كَثِيرًا مِّنَ الظَّنِّ...",
        translation: "O you who have believed, avoid much [negative] assumption... And do not spy or backbite each other... (Saheeh International translation meaning; see full verse at source)",
      },
      {
        type: "quran",
        label: "Qur'an — The Prophet as mercy",
        reference: "Qur'an 21:107",
        url: "https://quran.com/21/107",
        note: "Affirms the Prophet (peace be upon him) was sent as a mercy to the worlds.",
      },
    ],
    keyTakeaways: [
      "Words can bring benefit or harm; Islam teaches responsible speech.",
      "Backbiting and harmful assumptions are warned against in the Qur'an.",
      "Mercy and kindness should be part of everyday Muslim character.",
    ],
    practicalApplication: [
      "Pause before forwarding or repeating unverified claims.",
      "Replace harsh speech with truthful and respectful words.",
      "Practice one act of mercy daily, especially toward family and neighbors.",
    ],
  },
];
