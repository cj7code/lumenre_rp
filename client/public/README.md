# Lumenre brand assets

Minimal double-circle logo for Lumenre. The mark contains two concentric blue outline circles and no text.

## Files
- `logo.svg` — scalable transparent master logo (recommended for headers and app UI).
- `logo.png`, `logo-512.png`, `logo-256.png` — transparent PNG exports.
- `favicon.svg`, `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png`, `favicon-64x64.png` — browser favicons.
- `apple-touch-icon.png` — 180×180 iOS home-screen icon on white.
- `apple-touch-icon-transparent.png` — transparent 180×180 variant.
- `android-chrome-192x192.png`, `android-chrome-512x512.png` — Android/PWA icons.
- `android-chrome-maskable-512x512.png` — maskable PWA icon with a blue background.
- `site.webmanifest` — PWA manifest.
- `browserconfig.xml` — legacy Windows tile color metadata.

## Install in a Vite + React app
1. Copy the image/icon files and `site.webmanifest` into the app's `public/` folder.
2. In `index.html`, put these tags inside `<head>` (remove duplicate favicon/apple/manifest tags if present):

```html
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="shortcut icon" href="/favicon.ico" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="theme-color" content="#123F91" />
```

Use `/logo.svg` in your app for a crisp, resolution-independent logo:
```jsx
<img src="/logo.svg" alt="Lumenre" />
```

## Brand color
- Deep blue: `#123F91`

The transparent logo files have no background fill. The standard Apple touch icon uses a white background for compatibility; the transparent alternative is also included.
