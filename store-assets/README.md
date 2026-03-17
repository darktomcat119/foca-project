# Store Assets Checklist

## Required Screenshots

### Android (Play Store)
- [ ] Phone screenshots (minimum 2, recommended 5-8)
  - Sizes: 320-3840px wide, 320-3840px tall, max 8MB each
  - Recommended: 1080x1920 (9:16 ratio)
- [ ] Feature graphic: 1024x500 PNG or JPG
- [ ] App icon: already at `assets/images/foca.png`

### iOS (App Store)
- [ ] 6.7" screenshots (iPhone 15 Pro Max): 1290x2796
- [ ] 6.5" screenshots (iPhone 14 Plus): 1284x2778
- [ ] 5.5" screenshots (iPhone 8 Plus): 1242x2208
- [ ] iPad Pro 12.9" (if supporting tablet): 2048x2732

## Recommended Screenshots to Capture

1. **Home screen** - StatsHeader with level, XP bar, coins, streak
2. **Daily check-in** - Coach conversation with task questions
3. **Reward summary** - Celebration effects after check-in
4. **Achievements gallery** - Grid of unlocked achievements
5. **Shop** - Power-ups and coach skins
6. **League** - Weekly leaderboard with rankings
7. **Statistics** - Heatmap and charts
8. **Journey map** - Progress visualization

## How to Capture Screenshots

```bash
# Using ADB for Android emulator
adb exec-out screencap -p > screenshot_01_home.png

# Or use the emulator's built-in screenshot tool
```

## Store Listing Text
See `store-listing-pt-BR.md` for complete store descriptions.

## Before Submission

- [ ] Privacy policy deployed at https://focae.web.app/privacy-policy.html
- [ ] Terms of service deployed at https://focae.web.app/terms-of-service.html
- [ ] Production build: `eas build --platform android --profile production`
- [ ] iOS build: `eas build --platform ios --profile production`
- [ ] Android submit: `eas submit --platform android --profile production`
- [ ] iOS submit: `eas submit --platform ios --profile production`
