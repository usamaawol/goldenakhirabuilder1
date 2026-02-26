# PWA Icons Setup Guide

## Current Status
Your app has placeholder files for PWA icons. You need to replace them with actual PNG images.

## Required Icons

1. **icon-192.png** - 192x192 pixels
2. **icon-512.png** - 512x512 pixels

## Quick Setup Options

### Option 1: Use Online Generator (Recommended)
1. Visit https://realfavicongenerator.net/
2. Upload your logo/icon (square image, at least 512x512px)
3. Configure settings:
   - iOS: Enable
   - Android: Enable
   - Windows: Optional
4. Generate icons
5. Download the package
6. Copy these files to your `public/` folder:
   - `android-chrome-192x192.png` → rename to `icon-192.png`
   - `android-chrome-512x512.png` → rename to `icon-512.png`

### Option 2: Use PWA Asset Generator
```bash
npm install -g pwa-asset-generator

# Generate from your logo
pwa-asset-generator logo.png public/ --icon-only --favicon
```

### Option 3: Manual Creation
If you have design software (Photoshop, Figma, etc.):

1. Create a 512x512px canvas
2. Design your icon (keep important elements in center 80%)
3. Export as PNG:
   - 512x512px → `icon-512.png`
   - 192x192px → `icon-192.png`
4. Place in `public/` folder

## Design Guidelines

### Safe Zone
- Keep important content within center 80% of canvas
- Avoid text near edges (may be cropped on some devices)

### Colors
- Use your brand colors
- Ensure good contrast
- Consider both light and dark backgrounds

### Style
- Simple, recognizable design
- Works well at small sizes
- Avoid fine details

### Current Theme Colors
Your app uses:
- Background: `#0a1128` (dark blue)
- Primary: `#c5922e` (gold)

## Icon Suggestions for Ramadan Faith

Consider these design elements:
- 🌙 Crescent moon
- ⭐ Star
- 📖 Quran/Book
- 🕌 Mosque silhouette
- Combination of moon + star

## Testing Your Icons

### Desktop (Chrome)
1. Open DevTools (F12)
2. Go to Application tab
3. Click "Manifest" in sidebar
4. Check if icons load correctly

### Android
1. Open app in Chrome
2. Menu → "Add to Home Screen"
3. Check icon appears correctly
4. Install and verify home screen icon

### iOS (Safari)
1. Open app in Safari
2. Share button → "Add to Home Screen"
3. Verify icon displays

## Verification Checklist

- [ ] Icons are PNG format
- [ ] Correct dimensions (192x192 and 512x512)
- [ ] Files named correctly
- [ ] Placed in `public/` folder
- [ ] No transparency issues
- [ ] Looks good on both light and dark backgrounds
- [ ] Tested on actual device

## After Adding Icons

1. Clear browser cache
2. Uninstall existing PWA (if installed)
3. Reinstall to see new icons
4. Test on multiple devices

## Troubleshooting

**Icons not showing?**
- Clear cache and hard reload (Ctrl+Shift+R)
- Check file names match manifest.json exactly
- Verify files are in public/ folder
- Check browser console for errors

**Icons look blurry?**
- Ensure you're using PNG, not JPG
- Verify exact dimensions (192x192, 512x512)
- Don't upscale smaller images

**Installation prompt not appearing?**
- Ensure HTTPS (or localhost)
- Check manifest.json is valid
- Verify service worker is registered
- Some browsers require user engagement first
