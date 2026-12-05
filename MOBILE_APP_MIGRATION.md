# Mobile App Migration Blueprint (iPhone App Store & Android Google Play)

## Verdict: ~95% Directly Reusable Today
The Cube4Fun website and all 127+ games (121 in Game Mode 1, 6 in Game Mode 2, plus Cube Ninja in Rocket Vault) are **highly portable** to both the **Apple App Store (iOS)** and **Google Play (Android)** without rewriting the game engines.

### Why Your Code Transfers Cleanly
1. **Zero root-relative asset paths**: Audited across all 23 HTML and 16 JS files (`0` `/...` absolute asset paths). Every script, stylesheet, icon, and page link is relative (`./` or filename), which works inside native iOS (`capacitor://localhost`) and Android (`https://localhost`) app bundles.
2. **Standard WebView-native engines**: Every game uses HTML5 Canvas2D, Pointer Events (`pointerdown`/`pointermove`/`pointerup` + `touch-action: none`), and Web Audio API — all natively accelerated in iOS `WKWebView` (Safari WebKit) and Android `WebView` (Chromium).
3. **Cloud sync already works over standard HTTPS `fetch`**: `arcade-accounts.js` syncs accounts, coins, upgrades, admin password hash, and high scores via Firebase Firestore REST API (no desktop-only SDK lock-in).
4. **Mobile viewport & PWA icons already built**: `viewport-fit=cover`, safe-area CSS insets (`env(safe-area-inset-*)`), Apple Touch Icons (`180/167/152px`), and maskable Android icons (`192/512px`) are already in place.
5. **Native Platform Bridge included (`mobile-bridge.js`)**: `window.CubePlatform` is loaded across the site and automatically adapts:
   - **Service Worker Guard**: Skips `navigator.serviceWorker.register()` inside native Capacitor/Cordova WebViews (`shouldRegisterServiceWorker()`), preventing conflicts with native bundled assets.
   - **Haptics**: Bridges to `Capacitor.Plugins.Haptics` natively (and `navigator.vibrate` on Android web).
   - **Storage Safety**: Mirrors critical keys (`cube_arcade_coins`, `cube_arcade_upgrades`, `cube_arcade_admin_pw_hash`, active account) to `Capacitor.Plugins.Preferences` inside native iOS/Android shells so iOS cache sweeps cannot wipe progress.
   - **Lifecycle & Android Back Button**: Hooks `Capacitor.Plugins.App` (`appStateChange`, `backButton`) + `visibilitychange`.
   - **External Links**: Opens off-site links via `Capacitor.Plugins.Browser` inside native shells.

---

## Best Migration Path: Capacitor (iOS + Android from One Codebase)

Capacitor wraps this exact repository into real native Xcode (`.xcodeproj`) and Android Studio projects with native plugins (Haptics, Preferences, SplashScreen, Share, In-App Browser).

### Step-by-Step Build Commands (When Ready to Publish)
1. Install Node.js LTS, Xcode (on macOS for iPhone App Store), and Android Studio (for Google Play).
2. Create a separate packaging folder (or branch) and copy the web assets (excluding huge `.pptx` / `.mp4` files if streaming videos from GitHub Pages/CDN so the initial app download stays small under ~10 MB):
   ```sh
   npm init -y
   npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
   npm install @capacitor/app @capacitor/browser @capacitor/haptics @capacitor/preferences @capacitor/splash-screen
   ```
3. Copy `capacitor.config.json` from this repo and set `"webDir"` to your cleaned `www` folder containing the HTML/JS/CSS/icons.
4. Generate native projects and sync:
   ```sh
   npx cap add ios
   npx cap add android
   npx cap sync
   ```
5. Open in native IDEs to sign and submit:
   - iOS App Store: `npx cap open ios` (Apple Developer Program `$99/yr`, archive & upload via Xcode / App Store Connect).
   - Android Google Play: `npx cap open android` (Google Play Console `$25` one-time, build signed `.aab` bundle).
   - *(Android faster web-only alternative: Bubblewrap / Trusted Web Activity (TWA) directly wraps `https://colehua.github.io/cube4fun/` for Google Play.)*

---

## Pre-Submission Checklist (4 Small Prep Items Before Store Review)
1. **Self-host Google Fonts (`Outfit`, `DynaPuff`)** in a `fonts/` folder so the app renders identically with zero network access in airplane mode.
2. **Stream or selectively bundle CubeTube `.mp4` videos**: Keep the 10 `.mp4` videos hosted on HTTPS (or on-demand download) so the App Store binary stays lightweight (~8–15 MB instead of >100 MB).
3. **App Store Guideline 4.2 & Privacy Policy**: Publish a short Privacy Policy URL (covering Firebase Firestore nickname/avatar/score storage and camera photo avatar usage with `NSCameraUsageDescription` / `NSPhotoLibraryUsageDescription` in iOS `Info.plist`).
4. **Keep Future Code Mobile-Ready**: Follow the Mobile Portability Guardrails added to `GEMINI.md` (relative paths only, `touch-action: none` on game canvases, `viewport-fit=cover`, `CubePlatform` bridge, no desktop-only APIs).
