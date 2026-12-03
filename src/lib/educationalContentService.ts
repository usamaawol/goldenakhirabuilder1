import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { parseEducationalContent } from "./adminParsers";
import { isContentStatus, normalizeContentInput } from "./adminValidation";
import type { ContentStatus, EducationalContent } from "./adminTypes";

const CONTENT = "educationalContent";

function requireAdminId(authorId: string): string {
  const clean = authorId.trim();
  if (!clean) throw new Error("An administrator account is required");
  return clean;
}

function byNewest(a: EducationalContent, b: EducationalContent): number {
  return (b.updatedAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0) -
    (a.updatedAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0);
}

// Fallback content shown when Firestore is unreachable or rules block the read.
// Real fix: deploy firestore.rules so published content is readable without auth.
const MOCK_EDUCATIONAL_CONTENT: EducationalContent[] = [
  {
    id: "mock-1",
    type: "tip",
    title: "The Importance of Bismillah",
    description: "Starting every action with the name of Allah.",
    content:
      "The Prophet ﷺ said: 'Every important word or matter that does not begin with the remembrance of Allah is maimed.' " +
      "(Ibn Majah). Make a habit of saying 'Bismillah' before eating, drinking, and beginning any task. " +
      "It is a declaration of reliance on Allah and brings barakah (blessing) to your actions.",
    category: "worship",
    coverImageUrl: null,
    reference: "Ibn Majah 1894",
    status: "published",
    authorId: "system",
    createdAt: null,
    updatedAt: null,
  },
  {
    id: "mock-2",
    type: "lesson",
    title: "Understanding Tawakkul (Trust in Allah)",
    description: "What it means to truly rely on Allah.",
    content:
      "Tawakkul does not mean neglecting effort. The Prophet ﷺ said: 'Tie your camel, then put your trust in Allah.' " +
      "(Tirmidhi). True tawakkul is doing everything within your ability and then leaving the outcome to Allah, " +
      "without anxiety or despair, knowing that Allah's decree is always in your best interest.",
    category: "aqidah",
    coverImageUrl: null,
    reference: "Tirmidhi 2517",
    status: "published",
    authorId: "system",
    createdAt: null,
    updatedAt: null,
  },
  {
    id: "mock-3",
    type: "reminder",
    title: "Morning & Evening Adhkar",
    description: "Protect yourself with the remembrance of Allah.",
    content:
      "The morning and evening adhkar (remembrances) are a shield the believer wears each day. " +
      "Among the most powerful is Ayat al-Kursi (2:255), Surah Al-Ikhlas, Al-Falaq, and An-Nas — recited three times each. " +
      "The Prophet ﷺ said whoever recites them in the morning and evening, nothing will harm them. " +
      "(Abu Dawud 5082). Set a small reminder and make this a daily non-negotiable.",
    category: "worship",
    coverImageUrl: null,
    reference: "Abu Dawud 5082",
    status: "published",
    authorId: "system",
    createdAt: null,
    updatedAt: null,
  },
  {
    id: "mock-4",
    type: "hadith_study",
    title: "Actions Are Judged by Intentions",
    description: "The foundational hadith on niyyah (intention).",
    content:
      "Umar ibn al-Khattab (RA) reported: The Messenger of Allah ﷺ said, " +
      "'Actions are judged by intentions, and every person will get what they intended.' " +
      "(Bukhari 1, Muslim 1907). This hadith is considered one of the pillars of Islamic jurisprudence. " +
      "Before any act of worship or good deed, pause and renew your intention purely for Allah's sake.",
    category: "hadith",
    coverImageUrl: null,
    reference: "Bukhari 1 / Muslim 1907",
    status: "published",
    authorId: "system",
    createdAt: null,
    updatedAt: null,
  },
  {
    id: "mock-5",
    type: "article",
    title: "The Virtue of Seeking Islamic Knowledge",
    description: "Why learning about Islam is an act of worship.",
    content:
      "The Prophet ﷺ said: 'Seeking knowledge is an obligation upon every Muslim.' (Ibn Majah 224). " +
      "Knowledge ('ilm) is what distinguishes worship from blind ritual. When you understand the why " +
      "behind your prayers, fasting, and character, your connection to Allah deepens. " +
      "Even 10 minutes a day reading a reliable tafsir or studying a hadith collection accumulates " +
      "into profound understanding over months and years.",
    category: "general",
    coverImageUrl: null,
    reference: "Ibn Majah 224",
    status: "published",
    authorId: "system",
    createdAt: null,
    updatedAt: null,
  },
];

export async function listPublishedContent(): Promise<EducationalContent[]> {
  try {
    const snapshot = await getDocs(query(collection(db, CONTENT), where("status", "==", "published")));
    return snapshot.docs
      .map((item) => parseEducationalContent(item.id, item.data()))
      .filter((item): item is EducationalContent => item !== null)
      .sort(byNewest);
  } catch (error) {
    // Firestore rules may block unauthenticated reads until the rules are deployed.
    // Return mock content so the Education page remains usable in the meantime.
    console.warn("listPublishedContent: Firestore read failed, using mock data.", error);
    return MOCK_EDUCATIONAL_CONTENT;
  }
}

export async function listAllContent(): Promise<EducationalContent[]> {
  const snapshot = await getDocs(collection(db, CONTENT));
  return snapshot.docs
    .map((item) => parseEducationalContent(item.id, item.data()))
    .filter((item): item is EducationalContent => item !== null)
    .sort(byNewest);
}

export async function getContent(contentId: string): Promise<EducationalContent | null> {
  const snapshot = await getDoc(doc(db, CONTENT, contentId));
  return snapshot.exists() ? parseEducationalContent(snapshot.id, snapshot.data()) : null;
}

export async function saveContent(
  authorId: string,
  input: Parameters<typeof normalizeContentInput>[0],
  contentId?: string,
): Promise<string> {
  const clean = normalizeContentInput(input);
  const adminId = requireAdminId(authorId);
  const payload = { ...clean, updatedAt: serverTimestamp() };

  if (contentId) {
    await updateDoc(doc(db, CONTENT, contentId), payload);
    return contentId;
  }

  const created = await addDoc(collection(db, CONTENT), {
    ...payload,
    authorId: adminId,
    createdAt: serverTimestamp(),
  });
  return created.id;
}

export async function setContentStatus(contentId: string, status: unknown): Promise<void> {
  if (!isContentStatus(status)) throw new Error("Invalid content status");
  await updateDoc(doc(db, CONTENT, contentId), {
    status: status as ContentStatus,
    updatedAt: serverTimestamp(),
  });
}
