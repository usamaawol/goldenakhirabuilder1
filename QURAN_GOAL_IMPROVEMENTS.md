# Quran Goal System - Improvements

## What's New?

The Quran Challenge page now has a flexible goal system where users can customize their targets with increment/decrement buttons based on the reading unit and period.

---

## Features Implemented

### 1. ✅ Smart Increment Amounts

The increment buttons now adjust based on the unit and period:

#### Daily Goals:
- **Pages**: +5 / -5
- **Surah**: +1 / -1
- **Juz**: +1 / -1

#### Weekly Goals:
- **Pages**: +10 / -10
- **Surah**: +2 / -2
- **Juz**: +1 / -1

### 2. ✅ Increment/Decrement Buttons

Users can now use **+** and **-** buttons to adjust their target:
- Click **+** to increase by the increment amount
- Click **-** to decrease by the increment amount
- Large number displayed in the center shows current target

### 3. ✅ Monthly Quran Completions

For monthly goals, users can select how many times they want to complete the entire Quran:
- Options: **1x, 2x, 3x, 4x, 5x, 6x**
- Automatically calculates:
  - Daily pages needed
  - Daily Juz needed
  - Total pages for the month

#### Example:
- Select **2x** (complete Quran twice)
- Daily pages needed: **41 pages** (2 × 604 ÷ 30)
- Daily Juz needed: **2 Juz**
- Total pages: **1208 pages**

### 4. ✅ Weekly Daily Breakdown

For weekly goals, shows how many pages/surah/juz needed per day:
- Example: 50 pages weekly = **8 pages per day**

### 5. ✅ Preset Quick Select

Quick select buttons for common targets:
- **Pages**: 5, 10, 20, 30
- **Surah**: 1, 2, 3, 5
- **Juz**: 1, 2, 3, 4

### 6. ✅ Edit Anytime

Users can edit their goals anytime:
- Change reading unit (Pages/Surah/Juz)
- Adjust target with +/- buttons
- Select different presets
- For monthly: change completion count
- Click "Save" to update

---

## User Flow

### Daily Goal Example:

1. Select **Daily** tab
2. Select **Pages** as reading unit
3. Use **+** button to increase target (increments by 5)
4. Or click preset button (5, 10, 20, 30)
5. Current target shows in large number
6. Click **Set Goal** to save

### Weekly Goal Example:

1. Select **Weekly** tab
2. Select **Surah** as reading unit
3. Use **+/-** buttons to adjust (increments by 2)
4. See daily breakdown: "X surah per day"
5. Click **Save Weekly Goal**

### Monthly Goal Example:

1. Select **Monthly** tab
2. Choose completion count: **1x, 2x, 3x, 4x, 5x, or 6x**
3. See automatic calculations:
   - Daily pages needed
   - Daily Juz needed
   - Total pages
4. Click **Save Monthly Goal**

---

## Technical Details

### Increment Logic:

```typescript
const getIncrementAmount = (unit: Unit, period: Period): number => {
  if (period === "daily") {
    if (unit === "pages") return 5;
    if (unit === "surah") return 1;
    if (unit === "juz") return 1;
  }
  if (period === "weekly") {
    if (unit === "pages") return 10;
    if (unit === "surah") return 2;
    if (unit === "juz") return 1;
  }
  return 1;
};
```

### Monthly Calculation:

```typescript
// Total pages = completions × 604 (total pages in Quran)
const totalPages = monthlyCompletions * 604;

// Daily pages = total pages ÷ 30 days
const dailyPages = Math.ceil(totalPages / 30);

// Daily Juz = completions × 30 Juz ÷ 30 days
const dailyJuz = Math.ceil((monthlyCompletions * 30) / 30);
```

---

## UI Components

### Increment/Decrement Section:

```
┌─────────────────────────────────┐
│  Weekly Target                  │
│                                 │
│  ┌───┐    ┌────┐    ┌───┐     │
│  │ - │    │ 50 │    │ + │     │
│  └───┘    └────┘    └───┘     │
│                                 │
│  ┌───┐ ┌───┐ ┌────┐ ┌────┐   │
│  │ 30│ │ 50│ │100 │ │150 │   │
│  └───┘ └───┘ └────┘ └────┘   │
│                                 │
│  Daily target needed            │
│       8 page                    │
│       per day                   │
└─────────────────────────────────┘
```

### Monthly Completions:

```
┌─────────────────────────────────┐
│  How many full Quran            │
│  completions this month?        │
│                                 │
│  ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐│
│  │1x │ │2x │ │3x │ │4x │ │5x ││
│  └───┘ └───┘ └───┘ └───┘ └───┘│
│  ┌───┐                          │
│  │6x │                          │
│  └───┘                          │
│                                 │
│  Daily pages needed      21     │
│  Daily Juz needed         1     │
│  Total pages            604     │
└─────────────────────────────────┘
```

---

## Files Modified

1. `src/pages/QuranChallengePage.tsx`
   - Added `getIncrementAmount()` function
   - Added `monthlyCompletions` state
   - Added `incrementTarget()` and `decrementTarget()` functions
   - Updated UI with +/- buttons
   - Added monthly completions selector
   - Added daily breakdown calculations

---

## Testing Instructions

### Test 1: Daily Goal with Pages
1. Go to Quran Challenge
2. Select **Daily** tab
3. Select **Pages**
4. Click **+** button multiple times
5. **Expected**: Target increases by 5 each time
6. Click **-** button
7. **Expected**: Target decreases by 5

### Test 2: Weekly Goal with Surah
1. Select **Weekly** tab
2. Select **Surah**
3. Click **+** button
4. **Expected**: Target increases by 2
5. Check daily breakdown
6. **Expected**: Shows "X surah per day"

### Test 3: Monthly Completions
1. Select **Monthly** tab
2. Click **2x** button
3. **Expected**: 
   - Daily pages needed: 41
   - Daily Juz needed: 2
   - Total pages: 1208
4. Click **3x** button
5. **Expected**: Numbers update accordingly

### Test 4: Edit Goal
1. Set a daily goal of 10 pages
2. Click **Save Goal**
3. Change to 20 pages
4. Click **Save Goal** again
5. **Expected**: Goal updates successfully

---

## Success Criteria

✅ Increment amounts match requirements
✅ +/- buttons work correctly
✅ Monthly completions selector works
✅ Daily breakdown calculations are correct
✅ Users can edit goals anytime
✅ Preset buttons work
✅ All periods (Daily/Weekly/Monthly) work
✅ All units (Pages/Surah/Juz) work

---

## Summary

The Quran Goal system is now fully flexible:
- Smart increment amounts based on unit and period
- Easy +/- buttons for quick adjustments
- Monthly completions with automatic calculations
- Daily breakdown for weekly goals
- Edit anytime functionality
- Preset quick select buttons

Users have complete control over their Quran reading goals! 🎯📖
