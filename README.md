# Riya ♥ Babyy — Romantic Proposal App

A responsive, moonlit garden-themed romantic website with glowing side lights and flowers, a photo gallery, animated bouquet, editable love letter, proposal interaction, YES celebration, photo slideshow, browser-based WebM slideshow export, custom music upload, name settings, and share/copy controls.

## Run the website

### Easiest
1. Extract this folder.
2. Open `index.html` in a current Chrome browser.
3. Upload photos and optionally an audio file from the page.

Some browser features (clipboard, installability, and recording) work best when served from localhost instead of opening the file directly. For that, open a terminal in this folder and run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in Chrome.

## Publish a shareable link with GitHub Pages

1. Create a **public** GitHub repository. The website files and names in this project will be public.
2. Upload the contents of this folder to the repository root, including `.github/workflows/pages.yml`. `index.html` must be at the root.
3. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.
4. Open **Actions** and wait for the **Deploy to GitHub Pages** workflow to finish. Your site will be available at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.
5. Open that URL on any phone, on mobile data or another network, and share it.

The workflow redeploys whenever you push a change to the `main` branch. Photos, PDFs, and music uploaded through the page are stored only in the browser that uploaded them; they are not included in the public link or synced to other phones.

## Build an Android APK with Cordova

Prerequisites: Node.js LTS, Java JDK compatible with the installed Android SDK, Android Studio / Android SDK, and Android build tools. Install and configure these first; this project ZIP does not contain a compiled APK or Android SDK.

```bash
npm install -g cordova
cordova create RiyaBabyyApk com.riya.babyy.proposal "Riya and Babyy"
cd RiyaBabyyApk
```

Copy the contents of this project folder into the Cordova project's `www/` folder, replacing its default `index.html` and files. Then run:

```bash
cordova platform add android
cordova requirements android
cordova build android --release
```

Expected output path (verify it exists after a successful build):
`platforms/android/app/build/outputs/apk/release/app-release-unsigned.apk`

For a shareable installable release APK, sign it with Android Studio's **Build > Generate Signed Bundle / APK** flow, or use Android's signing tools. Do not share an unsigned APK as if it were a signed release. If Cordova reports missing SDK/JDK components, install the versions it names in Android Studio and rerun `cordova requirements android`.

## Notes / honest limitations

- Photos, PDFs, and music are saved in this browser's local IndexedDB storage; they are not uploaded to a server. They remain available after refresh on the same browser and device. Clearing browser/site data, using private browsing, or opening the page on another device can remove or hide them.
- The slideshow export creates a `.webm` video in browsers supporting `MediaRecorder` and canvas capture. Export support varies by browser; the app reports when unsupported.
- No copyrighted song is bundled. Upload audio you have permission to use.
- The GitHub Pages link is public. Do not upload private photos, PDFs, or music unless you want them publicly visible; browser uploads remain local and are not part of the hosted page.
- The app uses a Google Fonts stylesheet for typography when internet access is available; system fonts are fallbacks.
