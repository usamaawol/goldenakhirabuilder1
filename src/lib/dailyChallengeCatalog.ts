import type { DailyChallengeDefinition } from "./dailyChallengeTypes";

/**
 * Small, practical challenges. Religious evidence is stored only as a
 * reference label: no Qur'an/Hadith wording or Arabic translation is invented.
 */
export const DAILY_CHALLENGES: DailyChallengeDefinition[] = [
  {
    id: "quran-read",
    category: "quran",
    titleKey: "challengeQuranRead",
    descriptionKey: "challengeQuranReadDesc",
    evidenceType: "quran",
    referenceKey: "refQuran7320",
    route: "/quran",
    routeLabelKey: "openQuranReader",
  },
  {
    id: "salah-on-time",
    category: "salah",
    titleKey: "challengeSalahTime",
    descriptionKey: "challengeSalahTimeDesc",
    evidenceType: "quran",
    referenceKey: "refQuran4103",
    route: "/prayer-times",
    routeLabelKey: "prayerTimes",
  },
  {
    id: "dhikr-short",
    category: "dhikr",
    titleKey: "challengeDhikr",
    descriptionKey: "challengeDhikrDesc",
    evidenceType: "hadith",
    referenceKey: "refMuslim2694",
    route: "/dua-tasbih",
    routeLabelKey: "digitalTasbih",
  },
  {
    id: "dua-personal",
    category: "dua",
    titleKey: "challengeDua",
    descriptionKey: "challengeDuaDesc",
    evidenceType: "quran",
    referenceKey: "refQuran2186",
    route: "/dua-tasbih",
    routeLabelKey: "duaLibrary",
  },
  {
    id: "learning-review",
    category: "learning",
    titleKey: "challengeLearning",
    descriptionKey: "challengeLearningDesc",
    evidenceType: "suggested-activity",
    route: "/islamic-learning",
    routeLabelKey: "structuredLearning",
  },
  {
    id: "character-gentle",
    category: "character",
    titleKey: "challengeCharacter",
    descriptionKey: "challengeCharacterDesc",
    evidenceType: "hadith",
    referenceKey: "refBukhari6475",
  },
];

export const DAILY_CHALLENGE_BY_ID: Record<string, DailyChallengeDefinition> =
  Object.fromEntries(DAILY_CHALLENGES.map((challenge) => [challenge.id, challenge]));

export const DAILY_CHALLENGE_CATEGORIES = [
  "quran",
  "salah",
  "dhikr",
  "dua",
  "learning",
  "character",
] as const;
