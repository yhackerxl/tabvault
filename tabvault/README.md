# TabVault

**A zero-dependency, zero-RAM vertical tab manager for developers.**

TabVault parks inactive research tabs, pull requests, documentation, and cloud dashboards into a fast vertical sidebar backed by local extension storage—closing stashed tabs so they consume **0 MB of RAM** while leaving your pinned tabs, audio streams, and `localhost` dev servers untouched.

---

## Features

- **Zero Dependencies, Zero Telemetry**: Pure vanilla HTML, CSS, JavaScript, and Node.js built-in modules (`fs`, `path`, `zlib`). No frameworks, bundlers, analytics, or remote requests.
- **Smart `+ Stash All`**: Saves open tabs into your vault with URL deduplication, automatically skips **pinned tabs**, **audible tabs**, and **`localhost` / `127.0.0.1` dev servers**, guarantees at least one tab stays open in the window, and closes the stashed tabs to reclaim memory immediately.
- **`+ Current` Quick Park**: Stashes and closes only the currently active tab.
- **`Freeze RAM`**: Uses the native `tabs.discard()` API on inactive, non-pinned, non-audible tabs to drop their memory footprint to 0 MB without closing them from your tab strip.
- **`Pop` vs `Keep` Click Modes**:
  - **Pop** opens the saved URL in a new active tab and removes it from your vault.
  - **Keep** opens the saved URL while keeping it pinned inside your vault for repeated reference.
- **Auto-Category Tagging & Instant Filtering**: Automatically classifies saved URLs into `[CODE]`, `[DOCS]`, `[LOCAL]`, `[CLOUD]`, and `[OTHER]`, paired with a sticky search bar and monochrome filter tabs.
- **Inline 1-Line Dev Notes**: Attach quick context notes (e.g., `PR #142 auth middleware fix`) directly inside any tab row.
- **Portable Exports & Backups**: One-click **Copy MD** (Markdown checklist), **Export JSON**, and **Import JSON** with deduplicated merge.
- **Cross-Browser Keyboard Shortcut**: Toggle the sidebar instantly with **`Alt+V`** in Firefox, Google Chrome, Brave, and Microsoft Edge.

---

## Project Structure

```text
tabvault/
├── src/
│   ├── background.js          # Cross-browser Firefox sidebarAction & Chromium sidePanel controller
│   ├── icon.svg               # Minimalist 64x64 monochrome Black & White vector icon
│   ├── icons/                 # Generated 16x16, 48x48, 128x128 PNG icons (for Chromium stores)
│   ├── sidebar.html           # Vertical sidebar markup
│   ├── sidebar.css            # Pure monochrome Black & White stylesheet
│   └── sidebar.js             # Vault storage, auto-tagging, stashing, freezing, notes & I/O
├── manifests/
│   ├── manifest.firefox.json  # Firefox Manifest V3 (sidebar_action + gecko settings)
│   └── manifest.chromium.json # Chromium Manifest V3 (side_panel + service_worker)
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

This runs `scripts/generate-icons.js` to generate the PNG icons in `src/icons/`, builds unpacked extensions into `dist/firefox/` and `dist/chromium/`, and creates store-ready archives:

- `dist/firefox-tabvault.zip`
- `dist/chromium-tabvault.zip`

Additional scripts:

```bash
npm run icons   # Regenerate 16x16, 48x48, and 128x128 PNG icons only
npm run clean   # Remove the dist/ directory
```

---

## Browser Installation Guide

### Mozilla Firefox (121.0+)

1. Run `npm run build` in `tabvault/`.
2. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...**.
4. Select `tabvault/dist/firefox/manifest.json`.
5. Press **`Alt+V`** or click the TabVault toolbar icon to toggle the sidebar.

> For permanent installation, submit `dist/firefox-tabvault.zip` to [addons.mozilla.org](https://addons.mozilla.org/) (AMO) as a self-distributed or public add-on.

### Google Chrome

1. Run `npm run build` in `tabvault/`.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** and select the `tabvault/dist/chromium` folder.
5. Pin TabVault to the toolbar and click the icon (or press **`Alt+V`**) to open the side panel.

### Brave Browser

1. Run `npm run build` in `tabvault/`.
2. Open Brave and navigate to `brave://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select `tabvault/dist/chromium`.
5. Click the TabVault toolbar icon or press **`Alt+V`** to open the side panel.

### Microsoft Edge

1. Run `npm run build` in `tabvault/`.
2. Open Edge and navigate to `edge://extensions`.
3. Enable **Developer mode** in the left sidebar.
4. Click **Load unpacked** and select `tabvault/dist/chromium`.
5. Click the TabVault icon in the toolbar (or press **`Alt+V`**) to launch the side panel.

---

## Privacy & Permissions

- `tabs`: Required to read tab titles/URLs when stashing, close stashed tabs, open restored tabs, and discard inactive tabs via **Freeze RAM**.
- `storage`: Required to persist saved tabs, notes, and click-mode preferences locally in `storage.local`.
- `sidePanel` *(Chromium only)*: Required to host TabVault inside the native browser side panel.

TabVault makes **zero network requests** and collects **no user data** (`data_collection_permissions.required: ["none"]`).

---

## License

Licensed under the [MIT License](./LICENSE).
