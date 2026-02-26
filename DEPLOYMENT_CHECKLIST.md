# Deployment Checklist

## Pre-Deployment Steps

### 1. Firebase Setup
Ensure your Firebase project has these collections configured:

```
users/
  {userId}/
    - name: string
    - email: string
    - totalPoints: number
    - streak: number
    - role: "user" | "admin"
    - referralCode: string
    - photoURL: string | null
    - lastActiveDate: string
    - createdAt: timestamp

azkarProgress/
  {userId}/
    - morning: "2024-01-15" (date string)
    - evening: "2024-01-15"
    - sleep: "2024-01-15"
    - salah: "2024-01-15"
    - lastUpdated: timestamp

quranGoals/
  {userId}_{period}/
    - userId: string
    - period: "daily" | "weekly" | "monthly"
    - unit: "pages" | "surah" | "juz"
    - target: number
    - progress: number
    - createdAt: timestamp
    - updatedAt: timestamp

posts/
  {postId}/
    - author: string
    - authorId: string
    - content: string
    - timestamp: timestamp

leaderboard/ (optional cache)
  {entry}/
    - userId: string
    - name: string
    - totalPoints: number
    - streak: number
```

### 2. Firestore Security Rules
Deploy the rules provided in the initial response to Firebase Console:
1. Go to Firebase Console → Firestore Database → Rules
2. Paste the security rules
3. Publish

### 3. PWA Icons
- [ ] Replace `public/icon-192.png` with actual 192x192 PNG
- [ ] Replace `public/icon-512.png` with actual 512x512 PNG
- [ ] See `PWA_ICONS_GUIDE.md` for detailed instructions

### 4. Environment Variables
Verify Firebase config in `src/lib/firebase.ts`:
- [ ] API Key is correct
- [ ] Project ID matches your Firebase project
- [ ] All Firebase services are enabled

### 5. Build Test
```bash
npm run build
npm run preview
```

Test the production build locally before deploying.

## Testing Checklist

### User Authentication
- [ ] Google Sign-In works
- [ ] User profile created on first login
- [ ] Logout works correctly

### Azkar System
- [ ] Complete morning azkar
- [ ] Verify points added to user
- [ ] Check completion locks until next day
- [ ] Test with different user accounts (no data mixing)

### Quran Goals
- [ ] Create daily goal
- [ ] Add progress
- [ ] Refresh page - progress persists
- [ ] Edit goal
- [ ] Switch between daily/weekly/monthly

### Leaderboard
- [ ] Shows real user data
- [ ] Sorted by points correctly
- [ ] Current user highlighted
- [ ] Updates when points earned

### Profile
- [ ] Edit name works
- [ ] Name updates across app
- [ ] Statistics display correctly
- [ ] Referral link copies/shares

### PWA
- [ ] Installable on Android
- [ ] Works offline (cached pages)
- [ ] Icons display correctly
- [ ] Standalone mode works

## Performance Optimization

### Before Deployment
- [ ] Run `npm run build` successfully
- [ ] Check bundle size (should be < 1MB)
- [ ] Test on slow 3G network
- [ ] Verify images are optimized

### Lighthouse Audit
Run Lighthouse in Chrome DevTools:
- [ ] Performance > 90
- [ ] Accessibility > 90
- [ ] Best Practices > 90
- [ ] PWA > 90
- [ ] SEO > 90

## Post-Deployment

### Monitoring
- [ ] Set up Firebase Analytics
- [ ] Monitor Firestore usage
- [ ] Check for errors in Firebase Console
- [ ] Monitor authentication success rate

### User Testing
- [ ] Test on real Android device
- [ ] Test on iOS (Safari)
- [ ] Test on desktop browsers
- [ ] Verify all features work in production

### Documentation
- [ ] Update README with deployment URL
- [ ] Document any custom setup steps
- [ ] Create user guide if needed

## Common Issues & Solutions

### Issue: PWA not installable
**Solution**: 
- Ensure HTTPS (or localhost)
- Check manifest.json is valid
- Verify service worker registered
- Clear cache and try again

### Issue: Firebase permission denied
**Solution**:
- Check Firestore rules are deployed
- Verify user is authenticated
- Check user.uid matches document path

### Issue: Icons not showing
**Solution**:
- Verify PNG files exist in public/
- Check file names match manifest.json
- Clear cache and reinstall PWA

### Issue: Data not persisting
**Solution**:
- Check Firebase connection
- Verify Firestore rules allow write
- Check browser console for errors

## Rollback Plan

If issues occur after deployment:

1. **Quick Fix**: Revert to previous commit
   ```bash
   git revert HEAD
   git push
   ```

2. **Database Issues**: 
   - Firestore rules can be reverted in Firebase Console
   - Data is not deleted, only access is controlled

3. **Critical Bug**:
   - Deploy maintenance page
   - Fix issue locally
   - Test thoroughly
   - Redeploy

## Support & Maintenance

### Regular Tasks
- Monitor Firebase usage (stay within free tier)
- Check for security updates
- Review user feedback
- Update dependencies monthly

### Scaling Considerations
- Firestore has generous free tier
- Consider Cloud Functions for complex operations
- Add caching for leaderboard if needed
- Monitor read/write operations

## Success Metrics

Track these metrics post-launch:
- Daily Active Users (DAU)
- Azkar completion rate
- Quran reading progress
- User retention (7-day, 30-day)
- PWA installation rate
- Average session duration

## Next Steps

After successful deployment:
1. Gather user feedback
2. Monitor analytics
3. Plan feature improvements
4. Consider adding:
   - Push notifications for prayer times
   - Social features (friends, groups)
   - Achievements and badges
   - Quran audio recitation
   - Prayer time calculator
