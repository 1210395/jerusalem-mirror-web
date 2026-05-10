# Jerusalem Heritage AI Mirror — Web

A single-page-app web version of the [jerusalem-mirror-flutter](https://github.com/1210395/jerusalem-mirror-flutter) mobile app. Same flow, same FAL backend, same QR-share download page — but runs in any modern browser with a webcam.

## Flow

`Welcome → Profile (gender) → Costume picker (filtered by gender) → Garment detail → Capture (webcam, 3-sec countdown, mirror flip) → Processing (FAL flux-2-pro/edit) → Result (with SHARE → QR modal)`

The QR code generated on the result screen encodes a URL on the **mobile app's GitHub Pages** (`https://1210395.github.io/jerusalem-mirror-flutter/share.html?img=...&name=...`), so a scanned QR opens the same heritage-themed download page used by the Android app.

## Stack

- Vanilla HTML / CSS / JS (no build step)
- `qrcodejs` from CDN for QR generation
- `getUserMedia` for webcam capture
- `fetch` to call the FAL image-edit endpoint
- Google Fonts: Playfair Display, Montserrat, Amiri, Almarai, Material Icons Outlined

## Deploy

Static files only — host anywhere that serves HTML. For GitHub Pages, push the folder to a repo and enable Pages on the root.

## Files

- `index.html` — SPA shell with all 7 screens
- `styles.css` — heritage gold-on-charcoal theme
- `app.js` — state machine, camera, FAL, QR
- `costumes.js` — bilingual costume catalogue (mirror of Flutter `lib/data/costumes.dart`)
- `assets/welcome_hero.jpg` — split-screen "you in history" hero
- `assets/costumes/*.jpg` — 8 reference costume photos

## Notes

- The FAL key is in client-side JS (matches mobile pattern). Replace before any production use, or proxy through a backend.
- Camera capture is mirrored client-side via canvas (`scale(-1, 1)`) so the saved image matches the live preview.
- Costume cards are filtered by `imageGender` matching the user's profile choice.
