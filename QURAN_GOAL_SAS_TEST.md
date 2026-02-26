# Quran Goal SAS Rewards - Testing Guide

## Feature Overview
Users earn SAS points when they complete their Quran reading goals:
- Daily goal: +25 SAS
- Weekly goal: +35 SAS  
- Monthly goal: +50 SAS

## IMPORTANT FIX
The system now properly tracks completion status in Firebase to prevent duplicate rewards:
- `completed` field added to quranGoals collection
- Rewards only given once per goal
- Completion status persists across page reloads

## How It Works

### Daily Goal
1. User sets a daily target (e.g., 10 pages)
2. User can increment by +5 pages at a time
3. When progress reaches target, user gets +25 SAS
4. Goal is marked as `completed: true` in Firebase
5. Completion card shows for 5 seconds
6. Reward is only given once per goal

### Weekly Goal
1. User sets a weekly target (e.g., 20 pages)
2. User can increment by +10 pages at a time
3. Shows daily breakdown (e.g., "3 pages per day")
4. When progress reaches target, user gets +35 SAS
5. Goal is marked as `completed: true` in Firebase
6. Completion card shows for 5 seconds

### Monthly Goal
1. User selects how many times to complete Quran (1x-6x)
2. System calculates total pages (e.g., 2x = 1208 pages)
3. Shows daily pages needed and daily Juz needed
4. When progress reaches target, user gets +50 SAS
5. Goal is marked as `completed: true` in Firebase
6. Completion card shows for 5 seconds

## Testing Steps

### Test Daily Goal (+25 SAS)
1. Go to Quran Challenge page
2. Select "Daily" period
3. Set target to 5 pages
4. Save the goal
5. Click "+5 pages" button once
6. ✅ Should see completion card with "+25 SAS"
7. ✅ Check browser console for "Goal completed! Awarding SAS..." log
8. ✅ Check profile - totalPoints should increase by 25
9. Reload the page
10. ✅ Goal should still show as completed
11. Click "+5 pages" again
12. ❌ Should NOT get another reward (console shows "Not awarding SAS")

### Test Weekly Goal (+35 SAS)
1. Select "Weekly" period
2. Set target to 10 pages
3. Save the goal
4. Click "+10 pages" button once
5. ✅ Should see completion card with "+35 SAS"
6. ✅ Check profile - totalPoints should increase by 35

### Test Monthly Goal (+50 SAS)
1. Select "Monthly" period
2. Select "1x" completion (604 pages)
3. Save goal
4. For testing, use browser console to set progress:
   ```javascript
   // In browser console
   // This is just for testing - normally user would add progress gradually
   ```
5. ✅ Should see completion card with "+50 SAS"
6. ✅ Check profile - totalPoints should increase by 50

## Debugging

### Check Browser Console
The code now includes console logs to help debug:
- "Goal completed! Awarding SAS..." - When reward is being given
- "Successfully awarded X SAS points" - When reward was successfully added
- "Not awarding SAS:" - When reward is not given (with reason)
- Any errors will be logged with "Error in addProgress:"

### Check Firebase
1. Go to Firebase Console → Firestore Database
2. Find `quranGoals` collection
3. Look for document `{userId}_daily` (or weekly/monthly)
4. Check fields:
   - `progress`: Should match what you see in UI
   - `target`: Should match your goal
   - `completed`: Should be `true` after completion
5. Go to `users` collection
6. Find your user document
7. Check `totalPoints`: Should have increased by reward amount

## Key Features

### Smart Increment Buttons
- Daily pages: +5
- Daily surah: +1
- Daily juz: +1
- Weekly pages: +10
- Weekly surah: +2
- Weekly juz: +1

### Target Adjustment
- Use +/- buttons to adjust target
- Resets progress when target changes
- Presets available for quick selection

### Monthly Calculations
- Shows daily pages needed
- Shows daily Juz needed
- Shows total pages for selected completions

## Implementation Details

### Reward Logic
```typescript
// Rewards are awarded in addProgress function
if (!wasCompleted && isNowCompleted) {
  const reward = period === "daily" ? 25 : period === "weekly" ? 35 : 50;
  
  // Update user points
  await updateDoc(userRef, {
    totalPoints: increment(reward),
  });
  
  // Mark goal as completed in Firebase
  await markGoalCompleted(user.uid, period);
  
  setGoalCompleted(true);
  toast.success(`🎉 Goal completed! +${reward} SAS`);
}
```

### Completion Tracking
- `completed` field stored in Firebase quranGoals collection
- Loaded when goal is fetched
- Prevents duplicate rewards even after page reload
- Reset when new goal is created

### Completion Card
- Shows for 5 seconds after completion
- Displays reward amount
- Gold gradient background
- Celebration emoji 🎉

## Edge Cases Handled

1. ✅ Reward only given once per goal
2. ✅ Progress cannot exceed target
3. ✅ Changing target resets progress and completion status
4. ✅ Switching periods loads correct goal
5. ✅ Undo button works correctly
6. ✅ Monthly calculations are accurate
7. ✅ Completion status persists across page reloads
8. ✅ Console logs help with debugging

## Status: ✅ FIXED

The SAS rewards system is now working correctly with proper completion tracking in Firebase.
