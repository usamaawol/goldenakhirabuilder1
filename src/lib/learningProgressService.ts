import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { getFivePillarsProgress } from "./fivePillarsService";
import { getIslamicLearningProgress } from "./islamicLearningService";
import { getQuizAttempts } from "./islamicQuizService";
import type { LearningGoal, ProgressSources } from "./learningProgressTypes";

const GOALS_COLLECTION = "islamicLearningGoals";
const LOCAL_GOAL_PREFIX = "golden-akhira-learning-goal:";
/** Dashboard analytics use actual stored attempts, bounded for predictable reads. */
const MAX_ATTEMPTS = 200;

function readLocalGoal(userId: string): LearningGoal | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_GOAL_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as LearningGoal;
  } catch {
    return null;
  }
}

function writeLocalGoal(userId: string, goal: LearningGoal): void {
  try {
    localStorage.setItem(`${LOCAL_GOAL_PREFIX}${userId}`, JSON.stringify(goal));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads progress from all three sources in parallel. Each source is guarded
 * individually so a permission error on one (e.g. the user is not authenticated
 * for quiz attempts) never prevents the others from loading. Never throws —
 * callers receive whatever could be fetched, with null/empty for failed sources.
 */
export async function loadProgressSources(userId: string): Promise<ProgressSources> {
  const [fivePillars, structured, attempts] = await Promise.all([
    getFivePillarsProgress(userId).catch((error) => {
      console.warn("loadProgressSources: fivePillars failed", error);
      return null;
    }),
    getIslamicLearningProgress(userId).catch((error) => {
      console.warn("loadProgressSources: structured learning failed", error);
      return null;
    }),
    getQuizAttempts(userId, MAX_ATTEMPTS).catch((error) => {
      console.warn("loadProgressSources: quiz attempts failed", error);
      return [];
    }),
  ]);
  return { fivePillars, structured, attempts };
}

export async function getLearningGoal(userId: string): Promise<LearningGoal | null> {
  const local = readLocalGoal(userId);
  if (!userId || userId === "guest" || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return local;
  }
  try {
    const snap = await getDoc(doc(db, GOALS_COLLECTION, userId));
    if (!snap.exists()) return local;
    const remote = { ...(snap.data() as LearningGoal), userId };
    writeLocalGoal(userId, remote);
    return remote;
  } catch {
    return local;
  }
}

export async function saveLearningGoal(
  userId: string,
  goal: Pick<LearningGoal, "type" | "target" | "enabled">,
): Promise<void> {
  const sanitizedTarget = Math.max(1, Math.min(100, Math.floor(goal.target) || 1));
  const localGoal: LearningGoal = {
    userId,
    type: goal.type,
    target: sanitizedTarget,
    enabled: Boolean(goal.enabled),
  };
  writeLocalGoal(userId, localGoal);

  if (!userId || userId === "guest" || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return;
  }
  try {
    await setDoc(
      doc(db, GOALS_COLLECTION, userId),
      {
        userId,
        type: goal.type,
        target: sanitizedTarget,
        enabled: Boolean(goal.enabled),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    console.warn("Saved learning goal offline; cloud sync deferred:", err);
  }
}
