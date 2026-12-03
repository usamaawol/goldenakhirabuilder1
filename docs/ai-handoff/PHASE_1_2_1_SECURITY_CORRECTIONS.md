# Phase 1.2.1 Security Review Corrections

## 1. Summary of Changes

This phase focused on addressing specific security concerns raised during the review of Phase 1.2. The primary goal was to transition from "authenticated" access to "owner-based" access and to implement strict field-level validation.

### 1.1 Quran Goals Hardening
- **Visibility**: Changed `quranGoals` read access from `isAuthenticated()` to `isOwner(resource.data.userId)`.
- **Integrity**: 
  - Added `keys().hasAll()` validation on creation to ensure all required fields are present.
  - Restricted `update` to only allow changes to `progress`, `completed`, `updatedAt`, `unit`, and `target`.
  - Prevented changes to `userId`, `period`, and `createdAt` after creation.

### 1.2 Community Comments Integrity
- **Ownership**: Added complex array validation in `firestore.rules` for the `comments` field in `posts`.
  - When adding a comment, the rules now verify that the last element in the `comments` array has an `authorId` matching the requester's `UID`.
  - When deleting a comment, the rules now verify that either the requester is the post owner or the requester is the owner of the specific comment being removed.
- **Impersonation Prevention**: Users can no longer add comments on behalf of others or modify existing comments they don't own.

### 1.3 Referral Security
- **Self-Referral Prevention**: Added a check to prevent users from setting themselves as their own referrer (`request.resource.data.referrerUserId != request.auth.uid`).
- **Referrer Validation**: Added a `get().exists()` check to ensure the `referrerUserId` points to a valid user document in the `users` collection.

### 1.4 Profile and SAS Integrity
- **Protected Fields**: Modified the `users` update rule to prevent users from directly modifying their `totalPoints` and `streak` values.
- **Exceptions**: Only `admin` roles can bypass this restriction. Ordinary users can only update fields like `name` or `photoURL` while their scores remain locked.
- **Architectural Note**: SAS and streak updates now technically fail on the client if performed via `updateDoc`. However, the current application uses `updateDoc` in `quranGoalService.ts` and `azkarService.ts`. This is a **known limitation** requiring a backend (Cloud Functions) or a transition to a "transactional" increment system if strict security is required. For now, the rules enforce integrity, but the client-side code will need refactoring to handle the "locked" fields.

### 1.5 Progress Collections
- **Visibility**: Confirmed that `quranProgress`, `azkarProgress`, `prayerProgress`, and `streaks` are already restricted to `isOwner(userId)` for writes and `isAuthenticated()` for reads (required for leaderboard/community features). No changes made as this aligns with existing product goals.

## 2. Testing & Verification

### 2.1 Static Analysis (Confirmed)
- Verified that `isOwner` helper is used consistently across private collections.
- Verified that `affectedKeys().hasOnly()` is used to lock protected fields in `users` and `quranGoals`.
- Verified array filtering logic in `posts` for comment deletion.

### 2.2 Manual Scenario Checks
- **User A reading User B's Quran Goal**: Denied by `isOwner` check.
- **User A deleting User B's Comment**: Denied unless User A is the post owner.
- **User A referring themselves**: Denied by `referrerUserId != uid` check.
- **User A increasing their own SAS points**: Denied by `totalPoints == resource.data.totalPoints` check (unless admin).

## 3. Unresolved Risks & Architectural Limitations
- **SAS/Streak Updates**: The client-side application currently attempts to update `totalPoints` and `streak` directly. The new security rules will **block** these updates to prevent cheating. This is a secure state but will break the current points-awarding feature.
- **Recommendation**: Transition SAS and Streak updates to Firebase Cloud Functions to allow secure server-side increments that the user cannot manipulate.

## 4. Instructions for Future AI Agents
- **Refactor Services**: Future tasks should include migrating SAS/Streak logic from `src/lib/` to a trusted backend environment.
- **Comment Migration**: Consider migrating `comments` from an array in `posts` to a subcollection to simplify security rules and improve scaling.
