import { isValidSasDateKey } from "./sasScoring";
import type { SasAwardRequest, SasAwardResult, SasActivityType } from "./sasTypes";

const AWARD_ACTIVITY_TYPES: SasActivityType[] = ["quran-goal", "azkar", "daily-challenge"];

/**
 * Trusted awarding boundary.
 *
 * There is no Cloud Function or other trusted backend in this repository.
 * This function intentionally performs no Firestore write and never touches
 * `users.totalPoints` or `users.streak`. It records the shape a future
 * authenticated, idempotent server endpoint would accept, and lets the UI give
 * honest feedback instead of claiming that points were awarded.
 */
export async function requestSasAward(request: SasAwardRequest): Promise<SasAwardResult> {
  if (
    !request
    || typeof request.userId !== "string" || request.userId.trim() === ""
    || typeof request.activityId !== "string" || request.activityId.trim() === ""
    || !AWARD_ACTIVITY_TYPES.includes(request.activityType)
    || !isValidSasDateKey(request.dateKey)
    || typeof request.points !== "number" || !Number.isFinite(request.points) || request.points <= 0
  ) {
    return { status: "rejected", messageKey: "sasAwardInvalid" };
  }

  return { status: "unavailable", messageKey: "sasAwardUnavailable" };
}
