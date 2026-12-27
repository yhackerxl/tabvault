# TabVault v1.1.0

**A zero-dependency, zero-RAM floating tab manager for developers.**

TabVault floats cleanly above any webpage inside an isolated Shadow DOM **White Frosted-Glass Widget** that you can drag anywhere on screen or collapse into a tiny draggable corner pill (`TabVault • 0`). Stashed tabs are closed immediately so they consume **0 MB of RAM**, while pinned tabs, audible tabs, and `localhost` dev servers stay untouched.

---

## Features

- **Zero Dependencies, Zero Telemetry**: Pure vanilla HTML, CSS, JavaScript, and Node.js built-in modules (`fs`, `path`, `zlib`). No frameworks, bundlers, analytics, or external requests.
- **Draggable & Minimizable Frosted-Glass Widget**:
  - Compact responsive footprint (`min(300px, calc(100vw - 24px))` × `min(460px, calc(100vh - 32px))`).
  - Isolated Shadow DOM (`z-index: 2147483647`) prevents host webpage CSS from breaking the layout.
  - Grab the header to drag anywhere within viewport bounds; `{ x, y }` coordinates persist across pages in `storage.local`.
  - Click `−` to minimize into a sleek draggable pill (`TabVault • 0`); click the pill to expand.
  - Click `×` to hide until reopened via the toolbar icon or **`Alt+V`**.
- **Smart `+ Stash All`**: Deduplicates URLs, automatically skips **pinned tabs**, **audible tabs**, and **`localhost` / `127.0.0.1` dev servers**, keeps at least one tab open in the window, and closes stashed tabs to reclaim RAM.
- **`+ Current` Quick Park**: Stashes and closes only the currently active tab.
- **`Freeze RAM`**: Uses `tabs.discard()` on inactive, non-pinned, non-audible tabs to drop RAM usage to 0 MB without closing them.
- **`Pop` vs `Keep` Modes**: Open saved URLs and either remove them (`Pop`) or retain them (`Keep`).
- **Auto-Tagging, Inline Notes & Backups**: Classifies tabs into `[CODE]`, `[DOCS]`, `[LOCAL]`, `[CLOUD]`, and `[OTHER]`, supports inline 1-line dev notes, Markdown checklist copy, and JSON export/import.
- **Restricted Page Fallback**: Invoking TabVault on `about:` or `chrome://` pages automatically opens the standalone frosted-glass `sidebar.html` view.

---

## Project Structure

```text
tabvault/
├── src/
│   ├── background.js          # MV3 background worker (STASH_TABS, FREEZE_TABS, OPEN_TAB, TOGGLE_VAULT)
│   ├── content.js             # Isolated Shadow DOM White Frosted-Glass Floating Widget
│   ├── icon.svg               # Minimalist 64x64 monochrome vector icon
│   ├── icons/                 # Generated 16x16, 48x48, 128x128 PNG icons
│   ├── sidebar.html           # Standalone fallback view for restricted browser pages
│   ├── sidebar.css            # White Frosted-Glass & Monochrome stylesheet
│   └── sidebar.js             # Standalone fallback logic
├── manifests/
│   ├── manifest.firefox.json  # Firefox MV3 v1.1.0 (gecko 140.0+, gecko_android 142.0+, 0 AMO warnings)
│   └── manifest.chromium.json # Chromium MV3 v1.1.0 (Chrome, Brave, Edge)
├── scripts/
│   └── generate-icons.js      # Zero-dependency Node.js PNG encoder (zlib + fs)
├── build.js                   # Zero-dependency cross-browser build & PKZIP packager
├── package.json
├── .gitignore
├── LICENSE
└── README.md
```

---

## Build Instructions

Requires **Node.js 18+** (no `npm install` required).

```bash
cd tabvault
npm run build
```

Generates PNG icons in `src/icons/`, unpacked builds in `dist/firefox/` and `dist/chromium/`, and store-ready archives:

- `dist/firefox-tabvault.zip`
- `dist/chromium-tabvault.zip`

---

## Browser Installation Guide

### Mozilla Firefox (140.0+)

1. Run `npm run build` inside `tabvault/`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `tabvault/dist/firefox/manifest.json`.
4. Press **`Alt+V`** or click the TabVault toolbar icon on any webpage to open the floating widget.

### Google Chrome / Brave / Microsoft Edge

1. Run `npm run build` inside `tabvault/`.
2. Open `chrome://extensions`, `brave://extensions`, or `edge://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select `tabvault/dist/chromium`.
5. Click the TabVault toolbar icon or press **`Alt+V`** on any page to launch the floating widget.

---

## Privacy & Permissions

- `tabs`: Required to read tab metadata when stashing, close stashed tabs, open restored tabs, and discard inactive tabs via **Freeze RAM**.
- `storage`: Required to store vaulted tabs, notes, click mode, and widget coordinates locally.

TabVault makes **zero network requests** and collects **no user data** (`data_collection_permissions.required: ["none"]`).

---

## License

Licensed under the [MIT License](./LICENSE).
