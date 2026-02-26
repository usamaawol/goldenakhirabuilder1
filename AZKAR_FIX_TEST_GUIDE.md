# Quick Test Guide - Azkar Locking Fix

## 🎯 What Was Fixed?

The azkar categories were locking too early, before you finished all the duas. Now they only lock when you click the "Finish & Claim Reward" button.

---

## ✅ Test 1: No More Premature Locking

### Steps:
1. Go to **Azkar** page
2. Click on **Morning Azkar**
3. Complete the first 3 duas (Ayat al-Kursi, Surah Al-Ikhlas, Surah Al-Falaq)
4. **DON'T complete all duas yet**
5. Click the **Back** button

### Expected Result:
✅ Morning Azkar is still **unlocked** (no lock icon)
✅ You can open it again
✅ Your progress is reset (you can start over)

### What This Proves:
The category doesn't lock until you finish ALL duas AND click the button.

---

## ✅ Test 2: Completion Card Appears

### Steps:
1. Open **Morning Azkar**
2. Complete ALL duas (tap through each one until all show checkmarks)
3. Scroll to the bottom

### Expected Result:
✅ A gold card appears with:
  - "🎉 Completed!"
  - "+20 SAS"
  - "Finish & Claim Reward" button

### What This Proves:
The system knows you finished but waits for your confirmation.

---

## ✅ Test 3: Claiming Reward Locks Category

### Steps:
1. After completing all duas (from Test 2)
2. Click the **"Finish & Claim Reward"** button

### Expected Result:
✅ You return to the azkar list
✅ Morning Azkar now shows a **lock icon**
✅ Your SAS points increased by 20
✅ Toast message: "Completed! +20 SAS"

### What This Proves:
Category only locks when you explicitly claim the reward.

---

## ✅ Test 4: Lock Screen Message

### Steps:
1. After locking Morning Azkar (from Test 3)
2. Try to open **Morning Azkar** again

### Expected Result:
✅ Lock screen appears with:
  - Lock icon 🔒
  - "Completed ✓"
  - "Come back tomorrow"
  - "+20 SAS"

### What This Proves:
The lock screen shows the correct message for daily azkar.

---

## ✅ Test 5: After Salah (5 Times Daily)

### Steps:
1. Open **After Salah** azkar
2. Complete all duas
3. Click "Finish & Claim Reward"
4. Check the counter on the azkar list

### Expected Result:
✅ Counter shows "1/5 completed"
✅ After Salah is still **unlocked**
✅ You can open it again

### Repeat 4 More Times:
5. Complete After Salah 4 more times
6. After each completion, counter updates: 2/5, 3/5, 4/5, 5/5

### After 5th Completion:
✅ After Salah shows **lock icon**
✅ Lock screen message: "Wait for the next prayer time"

### What This Proves:
After Salah can be done 5 times daily, then locks with a special message.

---

## ✅ Test 6: Can Leave Without Claiming

### Steps:
1. Open **Evening Azkar**
2. Complete all duas
3. See the completion card appear
4. **DON'T click the button**
5. Click **Back** button instead

### Expected Result:
✅ Evening Azkar is still **unlocked**
✅ No points were awarded
✅ You can open it again and claim later

### What This Proves:
You have control - category only locks when you click the button.

---

## 🎨 Visual Guide

### Before Fix (Problem):
```
1. Open Morning Azkar
2. Complete last dua
3. ❌ LOCKED IMMEDIATELY (no control!)
4. Can't review or go back
```

### After Fix (Solution):
```
1. Open Morning Azkar
2. Complete all duas
3. ✅ Completion card appears
4. Review if needed
5. Click "Finish & Claim Reward"
6. ✅ NOW it locks (you have control!)
```

---

## 📊 Summary of Changes

| Azkar Type | Completions | Lock Message | Reset Time |
|------------|-------------|--------------|------------|
| Morning | 1x daily | "Come back tomorrow" | Next day |
| Evening | 1x daily | "Come back tomorrow" | Next day |
| Sleep | 1x daily | "Come back tomorrow" | Next day |
| After Salah | 5x daily | "Wait for the next prayer time" | 5:30 AM daily |
| General Dua | Unlimited | Never locks | N/A |

---

## 🐛 If Something's Wrong

### Issue: Category locked too early
- **Solution**: Refresh the page (Ctrl+R or Cmd+R)
- The fix should prevent this now

### Issue: Completion card doesn't appear
- **Solution**: Make sure you completed ALL duas (all show checkmarks)
- Scroll down to see the card

### Issue: Button doesn't work
- **Solution**: Check your internet connection
- Try clicking again
- Check browser console for errors (F12)

---

## ✨ Key Improvements

1. ✅ **No premature locking** - Category only locks when you click button
2. ✅ **User control** - You decide when to claim reward
3. ✅ **Clear feedback** - Completion card shows you're done
4. ✅ **Better messages** - Different messages for different azkar types
5. ✅ **Smooth flow** - One button click to finish and claim

---

## 🎉 Success!

If all tests pass:
- ✅ Azkar categories work correctly
- ✅ No premature locking
- ✅ User has control over claiming
- ✅ After Salah works 5 times daily
- ✅ Lock messages are correct

You're all set! Enjoy using the improved azkar system! 🌙
