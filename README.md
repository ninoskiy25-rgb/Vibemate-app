# Vibemate

**Your Offline World — Save what you love. Watch anywhere.**

A mobile-first media player & offline vault built with zero external build dependencies (HTML5, CSS3, ES6 JavaScript, IndexedDB, Web Audio API, and Service Worker).

## What Works Out of the Box

- **Real Playback Engine (`js/media-engine.js`)**:
  - Plays local/imported video (`MP4`, `WebM`) in HTML5 `<video>`, audio files (`MP3`, `WAV`, `M4A`, `OGG`) via `<audio>`, and built-in tracks using real synthesized WAV audio paired with a live Web Audio `AnalyserNode` spectrum visualizer.
  - Real scrubbing, `-10s` / `+10s`, volume slider, mute toggle, and playback speed selector (`0.75x` – `2x`).
- **Real Offline Vault (`js/storage.js` + `sw.js`)**:
  - Stores downloaded and imported media blobs in **IndexedDB** (`vibemate-offline-db`) so items remain playable offline and across reloads.
  - **Export (`⤓`)** button in **Downloads** saves cached `.wav` / `.mp4` / `.mp3` files directly to your computer.
  - Service Worker (`sw.js`) caches the Vibemate app shell for offline use.
- **Import Local Files & Media URLs (`+`)**:
  - Click `+` in the header (or `+ Import Media`) to import video/audio files from your device or save a direct `.mp4`/`.mp3` URL.

## Run Locally

Run the included launcher script or VS Code build task (`Ctrl+Shift+B`):

```powershell
powershell -ExecutionPolicy Bypass -File .\start-vibemate.ps1
```

Then open **http://127.0.0.1:5500/**.

## Publish a live prototype on GitHub Pages

This repository includes a GitHub Actions workflow that publishes the static app whenever a commit is pushed to `main`.

1. Push the project to the GitHub repository's `main` branch.
2. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. Open the **Actions** tab and wait for **Deploy Vibemate to GitHub Pages** to finish.
4. Use the published URL shown in the deployment job. For this repository, it should be `https://ninoskiy25-rgb.github.io/Vibemate-app/`.

Future pushes to `main` redeploy the prototype automatically. This is a browser-only prototype: media and profile data are stored in each visitor's browser, and there is no shared account system or server-side database. Direct media URLs also need to allow browser playback and cross-origin downloads (CORS).
