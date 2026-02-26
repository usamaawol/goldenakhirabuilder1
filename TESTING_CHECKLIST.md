# Testing Checklist - All Improvements

## 🎯 Priority 1: After Salah Azkar - Complete Verses

### Test Steps:
1. Login to the app
2. Navigate to Azkar page
3. Click on "After Salah" azkar
4. Scroll through all duas and verify:

#### Expected Results:
- [ ] **Surah Al-Ikhlas**: Shows all 4 verses in Arabic
  ```
  قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ
  ```

- [ ] **Surah Al-Falaq**: Shows all 5 verses in Arabic
  ```
  قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ
  ```

- [ ] **Surah An-Nas**: Shows all 6 verses in Arabic
  ```
  قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ
  ```

- [ ] **Ayat al-Kursi**: Shows complete verse (2:255)
- [ ] **La ilaha illAllahu**: Shows complete dua with full text
- [ ] **Allahumma antas-Salam**: Shows complete dua

---

## 🎯 Priority 2: General Dua - Progressive Unlock

### Test Steps:

#### First Run (Sequential Completion):
1. Navigate to Azkar page
2. Click on "General Dua"
3. Verify initial state:
   - [ ] Step 1 is unlocked (clickable)
   - [ ] Steps 2-5 are locked (grayed out with lock icon)

4. Click Step 1 and complete all 10 duas
5. After completion:
   - [ ] Step 1 shows checkmark ✓
   - [ ] Step 1 has gold glow
   - [ ] Automatically returns to step selection
   - [ ] Step 2 is now unlocked
   - [ ] Steps 3-5 still locked

6. Complete Step 2 (15 duas)
   - [ ] Step 2 shows checkmark ✓
   - [ ] Step 3 unlocks
   - [ ] Steps 4-5 still locked

7. Complete Steps 3, 4, and 5 in order
   - [ ] Each step shows checkmark after completion
   - [ ] Next step unlocks after each completion

8. After completing Step 5:
   - [ ] All 5 steps show checkmarks
   - [ ] Gold completion card appears at top
   - [ ] "Start Again" button is visible
   - [ ] Message: "All Steps Completed! You can now replay from Step 1"

#### Second Run (Replay Mode):
9. Click "Start Again" button
   - [ ] All checkmarks clear
   - [ ] All 5 steps are now unlocked
   - [ ] Can click any step in any order

10. Complete steps in random order (e.g., 3 → 1 → 5 → 2 → 4)
    - [ ] Each step awards SAS points
    - [ ] Can complete any step at any time
    - [ ] After completing all 5, "Start Again" appears again

---

## 🎯 Priority 3: Leaderboard - All Users Visible

### Test Steps:
1. Navigate to Leaderboard page
2. Verify layout:

#### Promotion Zone (Top 7):
- [ ] Section header: "🏆 Promotion Zone (Top 7)"
- [ ] Shows exactly 7 users (or fewer if less than 7 total users)
- [ ] Has gold gradient background
- [ ] Has gold glow effect
- [ ] Users ranked 1-7 displayed vertically
- [ ] Rank 1 shows gold medal icon
- [ ] Rank 2 shows silver medal icon
- [ ] Rank 3 shows bronze medal icon
- [ ] Ranks 4-7 show number

#### All Rankings (Rank 8+):
- [ ] Section header: "All Rankings"
- [ ] Shows all remaining users below rank 7
- [ ] Users displayed vertically with rank numbers
- [ ] Shows users even with 0 SAS points
- [ ] Current user highlighted with gold border (if in this section)

#### General:
- [ ] Each user shows: rank, avatar/initial, name, streak, SAS points
- [ ] Current user marked with "(You)" text
- [ ] Smooth animations on load
- [ ] No pagination (shows all users up to 100)

---

## 🎯 Priority 4: Performance - Sub 2 Second Load

### Test Steps:

#### Initial Load Test:
1. Open Chrome DevTools (F12)
2. Go to Network tab
3. Check "Disable cache"
4. Reload page (Ctrl+Shift+R)
5. Measure time to interactive:
   - [ ] Page loads in < 2 seconds on 3G
   - [ ] Page loads in < 1 second on 4G/WiFi
   - [ ] Loading spinner appears immediately
   - [ ] Content appears smoothly

#### Navigation Test:
6. Navigate between pages (Home → Azkar → Quran → Leaderboard)
   - [ ] Each navigation is instant (< 100ms)
   - [ ] No loading spinner on subsequent navigations
   - [ ] Smooth transitions

#### Bundle Size Test:
7. Check Network tab after initial load:
   - [ ] Main bundle < 500KB (gzipped)
   - [ ] Vendor chunk loads separately
   - [ ] Firebase chunk loads separately
   - [ ] UI chunk loads separately
   - [ ] Pages load on-demand (lazy loading)

#### Lighthouse Test:
8. Run Lighthouse audit (DevTools → Lighthouse)
   - [ ] Performance score > 90
   - [ ] First Contentful Paint < 1.5s
   - [ ] Time to Interactive < 2.5s
   - [ ] Speed Index < 2.0s

---

## 🎯 Priority 5: PWA & Offline Support

### Test Steps:

#### Installation Test (Desktop):
1. Open app in Chrome/Edge
2. Look for install prompt in address bar
   - [ ] Install icon appears in address bar
   - [ ] Click install icon
   - [ ] Installation dialog appears
   - [ ] App name: "Ramadan Faith – Build Your Akhirah"
   - [ ] App icon displays correctly
   - [ ] Click "Install"
   - [ ] App opens in standalone window (no browser UI)
   - [ ] App appears in Start Menu/Applications

#### Installation Test (Android):
3. Open app in Chrome on Android
   - [ ] "Add to Home Screen" prompt appears
   - [ ] Click "Add to Home Screen"
   - [ ] App icon appears on home screen
   - [ ] Tap icon to open
   - [ ] Opens in fullscreen (no browser UI)
   - [ ] Status bar matches theme color (#c5922e)

#### Offline Test:
4. With app open and online:
   - [ ] Navigate through all pages
   - [ ] Complete an azkar
   - [ ] View leaderboard
   - [ ] View community posts

5. Turn off internet (Airplane mode or disable WiFi)
   - [ ] App still works
   - [ ] Can navigate between pages
   - [ ] Can view cached content
   - [ ] Azkar page loads
   - [ ] Quran page loads
   - [ ] Profile page loads

6. Try to complete azkar offline:
   - [ ] Can complete azkar
   - [ ] Progress tracked locally
   - [ ] Shows appropriate message if sync fails

7. Turn internet back on:
   - [ ] Data syncs automatically
   - [ ] Points update in Firebase
   - [ ] Leaderboard refreshes

#### Service Worker Test:
8. Open DevTools → Application → Service Workers
   - [ ] Service worker registered
   - [ ] Status: "activated and is running"
   - [ ] Update on reload enabled

9. Check Cache Storage:
   - [ ] "ramadan-faith-v2" cache exists
   - [ ] Contains: index.html, manifest.json, icons, quran-text.json
   - [ ] "ramadan-faith-runtime-v2" cache exists
   - [ ] Contains dynamically cached resources

#### Manifest Test:
10. DevTools → Application → Manifest
    - [ ] Name: "Ramadan Faith – Build Your Akhirah"
    - [ ] Short name: "Ramadan Faith"
    - [ ] Start URL: "/"
    - [ ] Display: "standalone"
    - [ ] Theme color: "#c5922e"
    - [ ] Background color: "#0a1128"
    - [ ] Icons: 192x192 and 512x512 present
    - [ ] Shortcuts: Azkar and Quran shortcuts visible

#### App Shortcuts Test (Android):
11. Long-press app icon on home screen
    - [ ] Context menu appears
    - [ ] "Azkar" shortcut visible
    - [ ] "Quran" shortcut visible
    - [ ] Tapping shortcuts opens respective pages

---

## 🔧 Developer Tests

### Build Test:
```bash
npm run build
```
- [ ] Build completes without errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
- [ ] Bundle size warnings (if any) are acceptable
- [ ] dist/ folder created with optimized files

### Preview Test:
```bash
npm run preview
```
- [ ] Preview server starts
- [ ] App loads correctly
- [ ] All features work in production build
- [ ] Service worker registers correctly

### Type Check:
```bash
npx tsc --noEmit
```
- [ ] No TypeScript errors

---

## 📱 Cross-Browser Testing

### Chrome/Edge:
- [ ] All features work
- [ ] PWA installable
- [ ] Offline mode works
- [ ] Performance is good

### Firefox:
- [ ] All features work
- [ ] PWA installable
- [ ] Offline mode works
- [ ] Performance is good

### Safari (Desktop):
- [ ] All features work
- [ ] PWA installable (Add to Dock)
- [ ] Offline mode works
- [ ] Performance is good

### Safari (iOS):
- [ ] All features work
- [ ] Add to Home Screen works
- [ ] Opens in standalone mode
- [ ] Offline mode works (limited)
- [ ] Performance is good

---

## ✅ Final Verification

After all tests pass:
- [ ] All 5 priorities implemented correctly
- [ ] No console errors
- [ ] No broken functionality
- [ ] Performance meets requirements
- [ ] PWA fully functional
- [ ] Ready for deployment

---

## 🐛 Known Issues / Limitations

### iOS Safari:
- Push notifications not supported
- Background sync limited
- Service worker has some limitations

### Solutions:
- Use in-app notifications for iOS
- Implement manual sync button
- Test thoroughly on iOS devices

---

## 📊 Success Metrics

- ✅ After Salah shows complete verses
- ✅ General Dua requires sequential completion
- ✅ Leaderboard shows all users
- ✅ Page load < 2 seconds
- ✅ App works 100% offline
- ✅ PWA installable on all devices
- ✅ Lighthouse score > 90
- ✅ No critical bugs
