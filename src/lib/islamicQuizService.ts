import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "./firebase";
import { QUIZ_QUESTIONS, QUIZ_CATEGORIES } from "./islamicQuizData";
import type { QuizAttempt, QuizCategory, QuizConfig, QuizDifficulty, QuizQuestion } from "./islamicQuizTypes";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function shuffleQuestionOptions(q: QuizQuestion): QuizQuestion {
  const indexed = q.options.map((opt, i) => ({ opt, i }));
  const shuffled = shuffle(indexed);
  const correctIndex = shuffled.findIndex((x) => x.i === q.correctIndex) as 0 | 1 | 2 | 3;
  return { ...q, options: shuffled.map((x) => x.opt) as [string, string, string, string], correctIndex };
}

export function getQuestionsByCategory(category: QuizCategory): QuizQuestion[] {
  return QUIZ_QUESTIONS.filter((q) => q.category === category);
}

export function buildQuiz(config: QuizConfig): QuizQuestion[] {
  let pool = [...QUIZ_QUESTIONS];

  if (config.mode === "category" && config.category) {
    pool = pool.filter((q) => q.category === config.category);
  } else if (config.mode === "difficulty" && config.difficulty) {
    pool = pool.filter((q) => q.difficulty === config.difficulty);
  } else if (config.mode === "quick" || config.mode === "mixed" || config.mode === "practice" || config.mode === "assessment") {
    // mixed pool; for mixed/quick try balancing categories
    if (config.mode === "quick" || config.mode === "mixed") {
      const byCat = QUIZ_CATEGORIES.map((c) => shuffle(pool.filter((q) => q.category === c.id)));
      const balanced: QuizQuestion[] = [];
      let i = 0;
      while (balanced.length < Math.min(config.count, pool.length)) {
        let added = false;
        for (const catQs of byCat) {
          if (balanced.length >= config.count) break;
          const q = catQs[i];
          if (q) { balanced.push(q); added = true; }
        }
        if (!added) break;
        i++;
      }
      return shuffle(balanced).slice(0, config.count).map(shuffleQuestionOptions);
    }
  }

  const selected = shuffle(pool).slice(0, Math.min(config.count, pool.length));
  return selected.map(shuffleQuestionOptions);
}

export function scoreQuiz(questions: QuizQuestion[], answers: Record<string, number | null>) {
  let score = 0;
  const details = questions.map((q) => {
    const selectedIndex = answers[q.id] ?? null;
    const correct = selectedIndex === q.correctIndex;
    if (correct) score++;
    return { questionId: q.id, selectedIndex, correct };
  });
  const total = questions.length;
  const percentage = total === 0 ? 0 : Math.round((score / total) * 100);
  return { score, total, percentage, details };
}

const LOCAL_QUIZ_ATTEMPTS_KEY_PREFIX = "golden-akhira-quiz-attempts:";

function readLocalQuizAttempts(userId: string): QuizAttempt[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_QUIZ_ATTEMPTS_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuizAttempt[]) : [];
  } catch {
    return [];
  }
}

function saveLocalQuizAttempt(attempt: Omit<QuizAttempt, "id" | "createdAt">): string | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const existing = readLocalQuizAttempts(attempt.userId);
    const next: QuizAttempt[] = [{ ...attempt, id }, ...existing].slice(0, 50);
    window.localStorage.setItem(`${LOCAL_QUIZ_ATTEMPTS_KEY_PREFIX}${attempt.userId}`, JSON.stringify(next));
    return id;
  } catch {
    return null;
  }
}

export async function saveQuizAttempt(attempt: Omit<QuizAttempt, "id" | "createdAt">): Promise<string | null> {
  try {
    const ref = await addDoc(collection(db, "islamicQuizAttempts"), {
      ...attempt,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (e) {
    console.warn("Firestore saveQuizAttempt failed, falling back to local storage", e);
    return saveLocalQuizAttempt(attempt);
  }
}

export async function getQuizAttempts(userId: string, max = 10): Promise<QuizAttempt[]> {
  const local = readLocalQuizAttempts(userId);
  try {
    const q = query(
      collection(db, "islamicQuizAttempts"),
      where("userId", "==", userId),
      orderBy("completedAt", "desc"),
      limit(max),
    );
    const snap = await getDocs(q);
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() } as QuizAttempt));
    const seen = new Set(remote.map((item) => item.id));
    const merged = [...remote, ...local.filter((item) => !seen.has(item.id))];
    merged.sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
    return merged.slice(0, max);
  } catch (e) {
    console.warn("Firestore getQuizAttempts failed, using local storage", e);
    return local.slice(0, max);
  }
}
