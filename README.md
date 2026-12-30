# Relic Nine (Android)

A first-person bullet hell with a deck of cards, set on an alien world.

## Install (first time only)

1. On your phone, open the **Releases** page of this repo and tap **relic-nine.apk**.
2. Open it and allow installs from your browser or Files when Android asks.
3. Tap **Install**. Play Protect may warn about an unknown app, which is normal for an app you built yourself.

Each APK is signed with a new throwaway key, so a new APK can't install over an old one:
uninstall first, which also clears your saved run. You'll rarely need a new one, because the game updates itself.

## Updates

Every change pushed to `main` is built and published to the `app-pages` branch. When the app opens
it downloads the new version, checks every file, and offers **App update ready > Use it now** on the
title screen. If you don't tap it, it switches the next time you open the app. A version that fails to
start is rolled back and skipped. Saved runs are kept.

A new APK is only needed for a new icon, a new launch screen or a new Android feature.

## Files

- `www/index.html`: the whole game. `www/app.js`: Back button and sound. `www/updater.js`: updates.
- `native/MainActivity.java`: full screen, and keeps the screen on.
- `icon/art.py`: draws the icon and launch screen.
- `scripts/`: build checks and publishing.
- `www/fonts/`: Chakra Petch (SIL Open Font License).
