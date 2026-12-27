/**
 * TabVault v1.1.0 — White Frosted-Glass Floating Widget (Shadow DOM Content Script)
 * Zero-dependency vanilla JavaScript, draggable anywhere on screen, minimizable to pill.
 */

(() => {
  if (globalThis.__TABVAULT_FLOATING_LOADED__) return;
  globalThis.__TABVAULT_FLOATING_LOADED__ = true;

  const api = globalThis.browser ?? globalThis.chrome;
  if (!api?.storage?.local || !api?.runtime) return;

  const STORAGE_KEYS = {
    TABS: 'tabvault_tabs',
    MODE: 'tabvault_mode',
    UI: 'tabvault_widget_ui',
  };

  const VALID_TAGS = ['Code', 'Docs', 'Local', 'Cloud', 'Other'];

  const state = {
    tabs: [],
    mode: 'pop',
    activeFilter: 'All',
    searchQuery: '',
    editingId: null,
    visible: false,
    minimized: false,
    pos: null, // { x, y }
    clearArmed: false,
    clearTimer: null,
    toastTimer: null,
  };

  /* ---------- Cross-Browser API Helpers ---------- */

  function callApi(target, method, ...args) {
    return new Promise((resolve, reject) => {
      if (!target || typeof target[method] !== 'function') {
        reject(new Error(`API method ${method} is unavailable.`));
        return;
      }

      try {
        const maybePromise = target[method](...args, (result) => {
          const lastError = api?.runtime?.lastError;
          if (lastError) {
            reject(new Error(lastError.message || 'Extension API error'));
          } else {
            resolve(result);
          }
        });

        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(resolve, reject);
        }
      } catch {
        try {
          Promise.resolve(target[method](...args)).then(resolve, reject);
        } catch (err) {
          reject(err);
        }
      }
    });
  }

  function storageGet(keys) {
    return callApi(api.storage.local, 'get', keys);
  }

  function storageSet(items) {
    return callApi(api.storage.local, 'set', items);
  }

  function sendMessage(payload) {
    return callApi(api.runtime, 'sendMessage', payload);
  }

  /* ---------- URL & Data Helpers ---------- */

  function isHttpUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url);
  }

  function parseHostname(url) {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch {
      return '';
    }
  }

  function normalizeUrl(url) {
    try {
      return new URL(url).toString();
    } catch {
      return String(url || '').trim();
    }
  }

  function createId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `tv_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function detectTag(url, title = '') {
    let host = '';
    let pathname = '';
    try {
      const parsed = new URL(url);
      host = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
    } catch {
      return 'Other';
    }

    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.test') ||
      /^192\.168\./.test(host) ||
      /^10\./.test(host)
    ) {
      return 'Local';
    }

    const cloudHosts = [
      'aws.amazon.com',
      'cloud.google.com',
      'portal.azure.com',
      'vercel.com',
      'netlify.com',
      'cloudflare.com',
      'render.com',
      'fly.io',
      'supabase.com',
      'firebase.google.com',
      'heroku.com',
      'digitalocean.com',
      'railway.app',
      'datadoghq.com',
      'grafana.com',
      'sentry.io',
    ];
    if (cloudHosts.some((d) => host === d || host.endsWith('.' + d))) {
      return 'Cloud';
    }

    const codeHosts = [
      'github.com',
      'gitlab.com',
      'bitbucket.org',
      'stackoverflow.com',
      'stackexchange.com',
      'npmjs.com',
      'crates.io',
      'pypi.org',
      'codepen.io',
      'codesandbox.io',
      'stackblitz.com',
      'replit.com',
      'leetcode.com',
      'linear.app',
    ];
    if (codeHosts.some((d) => host === d || host.endsWith('.' + d))) {
      return 'Code';
    }

    const docsHosts = [
      'developer.mozilla.org',
      'devdocs.io',
      'readthedocs.io',
      'readthedocs.org',
      'typescriptlang.org',
      'react.dev',
      'nodejs.org',
      'python.org',
      'go.dev',
      'rust-lang.org',
      'tailwindcss.com',
      'vitejs.dev',
      'w3.org',
    ];
    if (
      docsHosts.some((d) => host === d || host.endsWith('.' + d)) ||
      host.startsWith('docs.') ||
      host.startsWith('developer.') ||
      pathname.startsWith('/docs') ||
      pathname.includes('/documentation') ||
      /\bdocs\b|\bdocumentation\b|\bapi reference\b/i.test(title)
    ) {
      return 'Docs';
    }

    return 'Other';
  }

  /* ---------- SVG Icon Factory (No innerHTML) ---------- */

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function createLogoSvg(size = 16) {
    const svg = svgEl('svg', {
      width: size,
      height: size,
      viewBox: '0 0 64 64',
      fill: 'none',
      'aria-hidden': 'true',
    });
    svg.append(
      svgEl('rect', { x: 3, y: 3, width: 58, height: 58, rx: 10, fill: '#09090B' }),
      svgEl('rect', { x: 14, y: 16, width: 36, height: 7, rx: 2, fill: '#FFFFFF' }),
      svgEl('rect', { x: 14, y: 28.5, width: 26, height: 7, rx: 2, fill: '#A1A1AA' }),
      svgEl('rect', { x: 14, y: 41, width: 18, height: 7, rx: 2, fill: '#52525B' })
    );
    return svg;
  }

  function createGlyph(type, size = 12) {
    const svg = svgEl('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.6',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });

    if (type === 'freeze') {
      svg.append(
        svgEl('line', { x1: 12, y1: 2, x2: 12, y2: 22 }),
        svgEl('line', { x1: 2, y1: 12, x2: 22, y2: 12 }),
        svgEl('path', { d: 'm20 16-4-4 4-4' }),
        svgEl('path', { d: 'm4 8 4 4-4 4' }),
        svgEl('path', { d: 'm16 4-4 4-4-4' }),
        svgEl('path', { d: 'm8 20 4-4 4 4' })
      );
    } else if (type === 'search') {
      svg.append(
        svgEl('circle', { cx: 11, cy: 11, r: 8 }),
        svgEl('path', { d: 'm21 21-4.3-4.3' })
      );
    } else if (type === 'minus') {
      svg.append(svgEl('line', { x1: 5, y1: 12, x2: 19, y2: 12 }));
    } else if (type === 'close') {
      svg.append(
        svgEl('path', { d: 'M18 6 6 18' }),
        svgEl('path', { d: 'm6 6 12 12' })
      );
    }
    return svg;
  }

  /* ---------- Isolated Shadow DOM Host & Styles ---------- */

  const STYLES = `
:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: #09090b;
  -webkit-font-smoothing: antialiased;
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.tv-hidden {
  display: none !important;
}

/* ---------- Floating Panel ---------- */
.tv-panel {
  position: fixed;
  pointer-events: auto;
  width: min(300px, calc(100vw - 24px));
  max-height: min(460px, calc(100vh - 32px));
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  border: 1px solid rgba(0, 0, 0, 0.14);
  border-radius: 10px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.14), 0 1px 3px rgba(0, 0, 0, 0.08);
  color: #09090b;
  font-size: 12px;
  line-height: 1.4;
  overflow: hidden;
  user-select: none;
}

.tv-panel.is-dragging,
.tv-pill.is-dragging {
  cursor: grabbing;
}

/* ---------- Draggable Header ---------- */
.tv-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 9px 10px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.09);
  cursor: grab;
  touch-action: none;
  flex-shrink: 0;
}

.tv-brand {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.tv-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #09090b;
  white-space: nowrap;
}

.tv-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 5px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.06);
  border: 1px solid rgba(0, 0, 0, 0.1);
  color: #09090b;
  font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.tv-header-right {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.tv-mode {
  display: inline-flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 5px;
  padding: 1.5px;
}

.tv-mode-btn {
  border: none;
  background: transparent;
  color: #52525b;
  font-family: inherit;
  font-size: 10px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 3.5px;
  cursor: pointer;
  transition: background 100ms ease, color 100ms ease;
}

.tv-mode-btn:hover {
  color: #09090b;
}

.tv-mode-btn.is-active {
  background: #09090b;
  color: #ffffff;
  font-weight: 600;
}

.tv-win-btn {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: #52525b;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 100ms ease, color 100ms ease, border-color 100ms ease;
}

.tv-win-btn:hover {
  background: rgba(0, 0, 0, 0.07);
  color: #09090b;
}

/* ---------- Action Row ---------- */
.tv-actions {
  display: grid;
  grid-template-columns: 1.05fr 0.85fr 1.1fr;
  gap: 5px;
  padding: 8px 10px 6px;
  flex-shrink: 0;
}

.tv-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 7px;
  border-radius: 5px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: -0.01em;
  cursor: pointer;
  white-space: nowrap;
  transition: background 100ms ease, border-color 100ms ease, color 100ms ease;
}

.tv-btn--primary {
  background: #09090b;
  border: 1px solid #09090b;
  color: #ffffff;
}

.tv-btn--primary:hover {
  background: #27272a;
  border-color: #27272a;
}

.tv-btn--secondary {
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(0, 0, 0, 0.14);
  color: #09090b;
}

.tv-btn--secondary:hover {
  background: rgba(255, 255, 255, 0.96);
  border-color: rgba(0, 0, 0, 0.28);
}

/* ---------- Search & Filter Row ---------- */
.tv-controls {
  padding: 2px 10px 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.09);
  flex-shrink: 0;
}

.tv-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}

.tv-search-icon {
  position: absolute;
  left: 8px;
  color: #71717a;
  pointer-events: none;
  display: inline-flex;
}

.tv-search {
  width: 100%;
  height: 27px;
  padding: 0 24px 0 26px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(0, 0, 0, 0.14);
  border-radius: 5px;
  color: #09090b;
  font-family: inherit;
  font-size: 11px;
  outline: none;
  user-select: text;
}

.tv-search::placeholder {
  color: #71717a;
}

.tv-search:focus {
  border-color: #09090b;
  background: rgba(255, 255, 255, 0.96);
}

.tv-search-clear {
  position: absolute;
  right: 4px;
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: #52525b;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.tv-search-clear:hover {
  background: rgba(0, 0, 0, 0.08);
  color: #09090b;
}

.tv-filters {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

.tv-filters::-webkit-scrollbar {
  display: none;
}

.tv-filter-btn {
  flex-shrink: 0;
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: rgba(255, 255, 255, 0.65);
  color: #52525b;
  font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 100ms ease, color 100ms ease, border-color 100ms ease;
}

.tv-filter-btn:hover {
  background: rgba(255, 255, 255, 0.95);
  color: #09090b;
}

.tv-filter-btn.is-active {
  background: #09090b;
  border-color: #09090b;
  color: #ffffff;
  font-weight: 600;
}

/* ---------- Toast ---------- */
.tv-toast {
  margin: 6px 10px 0;
  padding: 5px 8px;
  border-radius: 5px;
  background: rgba(9, 9, 11, 0.9);
  color: #ffffff;
  font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  flex-shrink: 0;
}

/* ---------- Scrollable Tab List ---------- */
.tv-list {
  flex: 1 1 auto;
  overflow-y: auto;
  min-height: 92px;
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
}

.tv-list::-webkit-scrollbar {
  width: 4px;
}

.tv-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 2px;
}

.tv-item {
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  padding: 6px 10px;
  cursor: pointer;
  transition: background 100ms ease;
}

.tv-item:hover {
  background: rgba(0, 0, 0, 0.045);
}

.tv-item-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 22px;
}

.tv-fav {
  width: 16px;
  height: 16px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.1);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 9px;
  font-weight: 600;
  color: #52525b;
}

.tv-fav img {
  width: 12px;
  height: 12px;
  object-fit: contain;
  filter: grayscale(100%);
}

.tv-item-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.tv-item-title {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11.5px;
  font-weight: 500;
  color: #09090b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tv-tag {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 9px;
  font-weight: 500;
  padding: 1px 4px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.06);
  border: 1px solid rgba(0, 0, 0, 0.1);
  color: #52525b;
  flex-shrink: 0;
}

.tv-item-actions {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 100ms ease;
}

.tv-item:hover .tv-item-actions,
.tv-item:focus-within .tv-item-actions,
.tv-item.is-editing .tv-item-actions {
  opacity: 1;
}

.tv-mini-btn {
  height: 20px;
  padding: 0 5px;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.14);
  background: rgba(255, 255, 255, 0.85);
  color: #09090b;
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 9.5px;
  cursor: pointer;
}

.tv-mini-btn:hover {
  background: #09090b;
  border-color: #09090b;
  color: #ffffff;
}

.tv-note {
  margin-top: 4px;
  margin-left: 22px;
  padding: 2px 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.045);
  border: 1px solid rgba(0, 0, 0, 0.08);
  color: #52525b;
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tv-note-form {
  margin-top: 5px;
  margin-left: 22px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.tv-note-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 24px;
  padding: 0 6px;
  border-radius: 4px;
  border: 1px solid #09090b;
  background: #ffffff;
  color: #09090b;
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 10px;
  outline: none;
  user-select: text;
}

.tv-empty {
  margin: 12px 10px;
  padding: 16px 12px;
  text-align: center;
  border-radius: 6px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  background: rgba(255, 255, 255, 0.5);
}

.tv-empty-title {
  font-size: 11.5px;
  font-weight: 600;
  color: #09090b;
}

.tv-empty-desc {
  margin-top: 3px;
  font-size: 10.5px;
  color: #71717a;
}

/* ---------- Footer ---------- */
.tv-footer {
  border-top: 1px solid rgba(0, 0, 0, 0.09);
  background: rgba(255, 255, 255, 0.55);
  padding: 7px 10px 8px;
  flex-shrink: 0;
}

.tv-ram-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 6px;
}

.tv-ram {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 10px;
  font-weight: 500;
  color: #52525b;
  font-variant-numeric: tabular-nums;
}

.tv-shortcut {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 9.5px;
  color: #71717a;
}

.tv-footer-btns {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.tv-footer-btn {
  height: 23px;
  padding: 0 4px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.13);
  background: rgba(255, 255, 255, 0.78);
  color: #09090b;
  font-family: inherit;
  font-size: 10px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 100ms ease, color 100ms ease;
}

.tv-footer-btn:hover {
  background: #ffffff;
  border-color: rgba(0, 0, 0, 0.28);
}

.tv-footer-btn.is-confirm {
  background: #09090b;
  border-color: #09090b;
  color: #ffffff;
  font-weight: 600;
}

/* ---------- Minimized Corner Pill ---------- */
.tv-pill {
  position: fixed;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(16px) saturate(160%);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  border: 1px solid rgba(0, 0, 0, 0.14);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14), 0 1px 3px rgba(0, 0, 0, 0.08);
  color: #09090b;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: -0.01em;
  cursor: grab;
  touch-action: none;
  user-select: none;
  transition: background 100ms ease, border-color 100ms ease;
}

.tv-pill:hover {
  background: rgba(255, 255, 255, 0.96);
  border-color: rgba(0, 0, 0, 0.24);
}

.tv-pill-dot {
  color: #71717a;
}

.tv-pill-count {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
`;

  const host = document.createElement('div');
  host.id = 'tabvault-floating-host';
  const shadow = host.attachShadow({ mode: 'open' });

  const styleTag = document.createElement('style');
  styleTag.textContent = STYLES;
  shadow.appendChild(styleTag);

  /* ---------- Build Floating Panel DOM ---------- */

  const panel = document.createElement('section');
  panel.className = 'tv-panel tv-hidden';
  panel.setAttribute('aria-label', 'TabVault Floating Panel');

  // Header
  const header = document.createElement('header');
  header.className = 'tv-header';

  const brand = document.createElement('div');
  brand.className = 'tv-brand';
  const titleEl = document.createElement('span');
  titleEl.className = 'tv-title';
  titleEl.textContent = 'TabVault';
  const countEl = document.createElement('span');
  countEl.className = 'tv-count';
  countEl.textContent = '0';
  brand.append(createLogoSvg(17), titleEl, countEl);

  const headerRight = document.createElement('div');
  headerRight.className = 'tv-header-right';

  const modeGroup = document.createElement('div');
  modeGroup.className = 'tv-mode';
  const btnPop = document.createElement('button');
  btnPop.type = 'button';
  btnPop.className = 'tv-mode-btn is-active';
  btnPop.textContent = 'Pop';
  const btnKeep = document.createElement('button');
  btnKeep.type = 'button';
  btnKeep.className = 'tv-mode-btn';
  btnKeep.textContent = 'Keep';
  modeGroup.append(btnPop, btnKeep);

  const btnMin = document.createElement('button');
  btnMin.type = 'button';
  btnMin.className = 'tv-win-btn';
  btnMin.title = 'Minimize to pill';
  btnMin.setAttribute('aria-label', 'Minimize TabVault');
  btnMin.appendChild(createGlyph('minus', 12));

  const btnClose = document.createElement('button');
  btnClose.type = 'button';
  btnClose.className = 'tv-win-btn';
  btnClose.title = 'Hide widget (Alt+V to reopen)';
  btnClose.setAttribute('aria-label', 'Hide TabVault');
  btnClose.appendChild(createGlyph('close', 12));

  headerRight.append(modeGroup, btnMin, btnClose);
  header.append(brand, headerRight);

  // Actions
  const actionsRow = document.createElement('div');
  actionsRow.className = 'tv-actions';

  const btnStashAll = document.createElement('button');
  btnStashAll.type = 'button';
  btnStashAll.className = 'tv-btn tv-btn--primary';
  btnStashAll.textContent = '+ Stash All';

  const btnStashCurrent = document.createElement('button');
  btnStashCurrent.type = 'button';
  btnStashCurrent.className = 'tv-btn tv-btn--secondary';
  btnStashCurrent.textContent = '+ Current';

  const btnFreeze = document.createElement('button');
  btnFreeze.type = 'button';
  btnFreeze.className = 'tv-btn tv-btn--secondary';
  const freezeLabel = document.createElement('span');
  freezeLabel.textContent = 'Freeze RAM';
  btnFreeze.append(createGlyph('freeze', 11), freezeLabel);

  actionsRow.append(btnStashAll, btnStashCurrent, btnFreeze);

  // Search + Filter
  const controls = document.createElement('div');
  controls.className = 'tv-controls';

  const searchWrap = document.createElement('div');
  searchWrap.className = 'tv-search-wrap';
  const searchIcon = document.createElement('span');
  searchIcon.className = 'tv-search-icon';
  searchIcon.appendChild(createGlyph('search', 11));

  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'tv-search';
  searchInput.placeholder = 'Filter title, domain, or note...';
  searchInput.autocomplete = 'off';
  searchInput.spellcheck = false;

  const searchClear = document.createElement('button');
  searchClear.type = 'button';
  searchClear.className = 'tv-search-clear tv-hidden';
  searchClear.setAttribute('aria-label', 'Clear search');
  searchClear.appendChild(createGlyph('close', 10));

  searchWrap.append(searchIcon, searchInput, searchClear);

  const filtersRow = document.createElement('div');
  filtersRow.className = 'tv-filters';
  const filterNames = ['All', ...VALID_TAGS];
  const filterButtons = [];
  for (const name of filterNames) {
    const fBtn = document.createElement('button');
    fBtn.type = 'button';
    fBtn.className = `tv-filter-btn${name === 'All' ? ' is-active' : ''}`;
    fBtn.dataset.filter = name;
    fBtn.textContent = name;
    filterButtons.push(fBtn);
    filtersRow.appendChild(fBtn);
  }
  controls.append(searchWrap, filtersRow);

  // Toast
  const toastEl = document.createElement('div');
  toastEl.className = 'tv-toast tv-hidden';
  toastEl.setAttribute('role', 'status');

  // List
  const listEl = document.createElement('div');
  listEl.className = 'tv-list';

  // Footer
  const footer = document.createElement('footer');
  footer.className = 'tv-footer';

  const ramRow = document.createElement('div');
  ramRow.className = 'tv-ram-row';
  const ramEl = document.createElement('span');
  ramEl.className = 'tv-ram';
  ramEl.textContent = '0 tabs parked at 0 MB RAM';
  const shortcutEl = document.createElement('span');
  shortcutEl.className = 'tv-shortcut';
  shortcutEl.textContent = 'Alt+V';
  ramRow.append(ramEl, shortcutEl);

  const footerBtns = document.createElement('div');
  footerBtns.className = 'tv-footer-btns';

  const btnCopyMd = document.createElement('button');
  btnCopyMd.type = 'button';
  btnCopyMd.className = 'tv-footer-btn';
  btnCopyMd.textContent = 'Copy MD';

  const btnExport = document.createElement('button');
  btnExport.type = 'button';
  btnExport.className = 'tv-footer-btn';
  btnExport.textContent = 'Export';

  const btnImport = document.createElement('button');
  btnImport.type = 'button';
  btnImport.className = 'tv-footer-btn';
  btnImport.textContent = 'Import';

  const btnClear = document.createElement('button');
  btnClear.type = 'button';
  btnClear.className = 'tv-footer-btn';
  btnClear.textContent = 'Clear';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.className = 'tv-hidden';

  footerBtns.append(btnCopyMd, btnExport, btnImport, btnClear, fileInput);
  footer.append(ramRow, footerBtns);

  panel.append(header, actionsRow, controls, toastEl, listEl, footer);

  /* ---------- Build Minimized Pill DOM ---------- */

  const pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'tv-pill tv-hidden';
  pill.title = 'Click to expand TabVault or drag to reposition';
  const pillLabel = document.createElement('span');
  pillLabel.textContent = 'TabVault';
  const pillDot = document.createElement('span');
  pillDot.className = 'tv-pill-dot';
  pillDot.textContent = '\u2022';
  const pillCount = document.createElement('span');
  pillCount.className = 'tv-pill-count';
  pillCount.textContent = '0';
  pill.append(createLogoSvg(15), pillLabel, pillDot, pillCount);

  shadow.append(panel, pill);

  function mountHost() {
    if (!host.isConnected && document.documentElement) {
      document.documentElement.appendChild(host);
    }
  }

  /* ---------- Positioning & Viewport Clamping ---------- */

  function getDefaultPosition(isMinimized) {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    if (isMinimized) {
      return { x: Math.max(12, vw - 144), y: Math.max(12, vh - 52) };
    }
    const width = Math.min(300, vw - 24);
    return { x: Math.max(12, vw - width - 16), y: 16 };
  }

  function clampPosition(x, y, targetEl) {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const rect = targetEl.getBoundingClientRect();
    const w = rect.width || (state.minimized ? 128 : Math.min(300, vw - 24));
    const h = rect.height || (state.minimized ? 34 : Math.min(460, vh - 32));
    return {
      x: Math.round(Math.min(Math.max(12, x), Math.max(12, vw - w - 12))),
      y: Math.round(Math.min(Math.max(12, y), Math.max(12, vh - h - 12))),
    };
  }

  function applyPosition() {
    const activeEl = state.minimized ? pill : panel;
    const raw = state.pos ?? getDefaultPosition(state.minimized);
    const clamped = clampPosition(raw.x, raw.y, activeEl);
    state.pos = clamped;
    panel.style.left = `${clamped.x}px`;
    panel.style.top = `${clamped.y}px`;
    pill.style.left = `${clamped.x}px`;
    pill.style.top = `${clamped.y}px`;
  }

  function persistUiState() {
    storageSet({
      [STORAGE_KEYS.UI]: {
        visible: state.visible,
        minimized: state.minimized,
        pos: state.pos,
      },
    }).catch(() => {});
  }

  /* ---------- Pointer Dragging ---------- */

  function attachDrag(handleEl, targetEl, { onClickWithoutDrag } = {}) {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let originX = 0;
    let originY = 0;

    handleEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (handleEl === header && e.target.closest('button')) return;

      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      const rect = targetEl.getBoundingClientRect();
      originX = rect.left;
      originY = rect.top;

      targetEl.classList.add('is-dragging');
      handleEl.setPointerCapture(e.pointerId);
    });

    handleEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) >= 4) {
        moved = true;
      }
      const next = clampPosition(originX + dx, originY + dy, targetEl);
      state.pos = next;
      targetEl.style.left = `${next.x}px`;
      targetEl.style.top = `${next.y}px`;
    });

    const finishDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      targetEl.classList.remove('is-dragging');
      try {
        handleEl.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer already released
      }

      if (moved) {
        persistUiState();
      } else if (typeof onClickWithoutDrag === 'function') {
        onClickWithoutDrag();
      }
    };

    handleEl.addEventListener('pointerup', finishDrag);
    handleEl.addEventListener('pointercancel', finishDrag);
  }

  attachDrag(header, panel);
  attachDrag(pill, pill, {
    onClickWithoutDrag: () => {
      state.minimized = false;
      renderVisibility();
      applyPosition();
      persistUiState();
    },
  });

  window.addEventListener('resize', () => {
    if (state.visible) {
      applyPosition();
    }
  });

  /* ---------- Toast & Rendering ---------- */

  function showToast(msg) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.remove('tv-hidden');
    state.toastTimer = setTimeout(() => {
      toastEl.classList.add('tv-hidden');
    }, 2400);
  }

  function renderVisibility() {
    mountHost();
    if (!state.visible) {
      panel.classList.add('tv-hidden');
      pill.classList.add('tv-hidden');
      return;
    }
    if (state.minimized) {
      panel.classList.add('tv-hidden');
      pill.classList.remove('tv-hidden');
    } else {
      pill.classList.add('tv-hidden');
      panel.classList.remove('tv-hidden');
    }
    requestAnimationFrame(applyPosition);
  }

  function syncModeUI() {
    btnPop.classList.toggle('is-active', state.mode === 'pop');
    btnKeep.classList.toggle('is-active', state.mode === 'keep');
  }

  function getFilteredTabs() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.tabs.filter((item) => {
      if (state.activeFilter !== 'All' && item.tag !== state.activeFilter) {
        return false;
      }
      if (!q) return true;
      const domain = parseHostname(item.url);
      return (
        item.title.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        domain.includes(q) ||
        item.tag.toLowerCase().includes(q) ||
        (item.note && item.note.toLowerCase().includes(q))
      );
    });
  }

  function buildTabItem(entry) {
    const domain = parseHostname(entry.url) || entry.url;
    const isEditing = state.editingId === entry.id;
    const tag = VALID_TAGS.includes(entry.tag) ? entry.tag : 'Other';

    const el = document.createElement('div');
    el.className = `tv-item${isEditing ? ' is-editing' : ''}`;
    el.addEventListener('click', async () => {
      if (state.editingId === entry.id) return;
      try {
        await sendMessage({
          type: 'OPEN_TAB',
          url: entry.url,
          id: entry.id,
          mode: state.mode,
        });
        if (state.mode === 'pop') {
          state.tabs = state.tabs.filter((t) => t.id !== entry.id);
          renderList();
        }
      } catch {
        showToast('Could not open tab.');
      }
    });

    const row = document.createElement('div');
    row.className = 'tv-item-row';

    const fav = document.createElement('div');
    fav.className = 'tv-fav';
    const fallbackLetter = (domain.replace(/^www\./, '')[0] || entry.title[0] || 'T').toUpperCase();
    if (entry.favIconUrl && isHttpUrl(entry.favIconUrl)) {
      const img = document.createElement('img');
      img.src = entry.favIconUrl;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        fav.textContent = fallbackLetter;
      }, { once: true });
      fav.appendChild(img);
    } else {
      fav.textContent = fallbackLetter;
    }

    const main = document.createElement('div');
    main.className = 'tv-item-main';
    const title = document.createElement('span');
    title.className = 'tv-item-title';
    title.textContent = entry.title;
    title.title = `${entry.title} — ${entry.url}`;

    const tagEl = document.createElement('span');
    tagEl.className = 'tv-tag';
    tagEl.textContent = `[${tag.toUpperCase()}]`;
    main.append(title, tagEl);

    const actions = document.createElement('div');
    actions.className = 'tv-item-actions';

    const noteBtn = document.createElement('button');
    noteBtn.type = 'button';
    noteBtn.className = 'tv-mini-btn';
    noteBtn.textContent = 'Note';
    noteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.editingId = isEditing ? null : entry.id;
      renderList();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'tv-mini-btn';
    delBtn.textContent = 'Del';
    delBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      state.tabs = state.tabs.filter((t) => t.id !== entry.id);
      if (state.editingId === entry.id) state.editingId = null;
      await storageSet({ [STORAGE_KEYS.TABS]: state.tabs });
      renderList();
    });

    actions.append(noteBtn, delBtn);
    row.append(fav, main, actions);
    el.appendChild(row);

    if (isEditing) {
      const form = document.createElement('form');
      form.className = 'tv-note-form';
      form.addEventListener('click', (e) => e.stopPropagation());
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const target = state.tabs.find((t) => t.id === entry.id);
        if (target) {
          target.note = input.value.trim();
          await storageSet({ [STORAGE_KEYS.TABS]: state.tabs });
        }
        state.editingId = null;
        renderList();
      });

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'tv-note-input';
      input.value = entry.note || '';
      input.placeholder = '1-line dev note...';
      input.maxLength = 140;
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          state.editingId = null;
          renderList();
        }
      });

      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'tv-mini-btn';
      saveBtn.textContent = 'Save';

      form.append(input, saveBtn);
      el.appendChild(form);
      queueMicrotask(() => input.focus());
    } else if (entry.note) {
      const note = document.createElement('div');
      note.className = 'tv-note';
      note.textContent = entry.note;
      note.title = entry.note;
      el.appendChild(note);
    }

    return el;
  }

  function renderList() {
    const total = state.tabs.length;
    countEl.textContent = String(total);
    pillCount.textContent = String(total);
    ramEl.textContent = `${total} ${total === 1 ? 'tab' : 'tabs'} parked at 0 MB RAM`;
    searchClear.classList.toggle('tv-hidden', state.searchQuery.length === 0);

    const filtered = getFilteredTabs();
    listEl.textContent = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tv-empty';
      const emptyTitle = document.createElement('div');
      emptyTitle.className = 'tv-empty-title';
      const emptyDesc = document.createElement('div');
      emptyDesc.className = 'tv-empty-desc';

      if (total === 0) {
        emptyTitle.textContent = 'Vault empty';
        emptyDesc.textContent = 'Click "+ Stash All" or "+ Current" to park tabs at 0 MB RAM.';
      } else {
        emptyTitle.textContent = 'No matching tabs';
        emptyDesc.textContent = 'Clear search or switch category filters.';
      }
      empty.append(emptyTitle, emptyDesc);
      listEl.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const entry of filtered) {
      frag.appendChild(buildTabItem(entry));
    }
    listEl.appendChild(frag);
  }

  /* ---------- Event Wiring ---------- */

  btnPop.addEventListener('click', () => {
    state.mode = 'pop';
    syncModeUI();
    storageSet({ [STORAGE_KEYS.MODE]: 'pop' }).catch(() => {});
  });

  btnKeep.addEventListener('click', () => {
    state.mode = 'keep';
    syncModeUI();
    storageSet({ [STORAGE_KEYS.MODE]: 'keep' }).catch(() => {});
  });

  btnMin.addEventListener('click', () => {
    state.minimized = true;
    renderVisibility();
    persistUiState();
  });

  btnClose.addEventListener('click', () => {
    state.visible = false;
    renderVisibility();
    persistUiState();
  });

  btnStashAll.addEventListener('click', async () => {
    try {
      const res = await sendMessage({ type: 'STASH_TABS', scope: 'all' });
      if (res?.ok) {
        showToast(res.message || 'Stashed open tabs.');
      } else {
        showToast(res?.message || 'No eligible tabs to stash.');
      }
    } catch {
      showToast('Stash failed.');
    }
  });

  btnStashCurrent.addEventListener('click', async () => {
    try {
      const res = await sendMessage({ type: 'STASH_TABS', scope: 'current' });
      if (res?.message) showToast(res.message);
    } catch {
      showToast('Could not stash current tab.');
    }
  });

  btnFreeze.addEventListener('click', async () => {
    try {
      const res = await sendMessage({ type: 'FREEZE_TABS' });
      if (res?.message) showToast(res.message);
    } catch {
      showToast('Freeze RAM failed.');
    }
  });

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderList();
  });

  searchClear.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    searchInput.focus();
    renderList();
  });

  filtersRow.addEventListener('click', (e) => {
    const btn = e.target.closest('.tv-filter-btn');
    if (!btn) return;
    state.activeFilter = btn.dataset.filter || 'All';
    for (const b of filterButtons) {
      b.classList.toggle('is-active', b.dataset.filter === state.activeFilter);
    }
    renderList();
  });

  btnCopyMd.addEventListener('click', async () => {
    const list = getFilteredTabs();
    if (list.length === 0) {
      showToast('No tabs to copy.');
      return;
    }
    const md = list
      .map((item) => {
        const title = item.title.replace(/\[/g, '\\[').replace(/\]/g, '\\]');
        const note = item.note ? ` — ${item.note}` : '';
        return `- [ ] [${title}](${item.url}) (${item.tag})${note}`;
      })
      .join('\n');
    try {
      await navigator.clipboard.writeText(md);
      showToast(`Copied ${list.length} tabs as Markdown.`);
    } catch {
      showToast('Clipboard blocked by page.');
    }
  });

  btnExport.addEventListener('click', () => {
    if (state.tabs.length === 0) {
      showToast('Vault is empty.');
      return;
    }
    const payload = {
      app: 'TabVault',
      version: 1,
      exportedAt: new Date().toISOString(),
      tabs: state.tabs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tabvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${state.tabs.length} tabs.`);
  });

  btnImport.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const rawTabs = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.tabs) ? parsed.tabs : null;
      if (!rawTabs) {
        showToast('Invalid JSON format.');
        return;
      }
      const existing = new Set(state.tabs.map((t) => normalizeUrl(t.url)));
      const incoming = [];
      for (const raw of rawTabs) {
        const url = normalizeUrl(raw.url);
        if (!isHttpUrl(url) || existing.has(url)) continue;
        existing.add(url);
        const title = (raw.title || '').trim() || parseHostname(url) || url;
        incoming.push({
          id: createId(),
          title,
          url,
          favIconUrl: typeof raw.favIconUrl === 'string' ? raw.favIconUrl : '',
          tag: VALID_TAGS.includes(raw.tag) ? raw.tag : detectTag(url, title),
          note: typeof raw.note === 'string' ? raw.note.trim() : '',
          savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
        });
      }
      state.tabs = [...incoming, ...state.tabs];
      await storageSet({ [STORAGE_KEYS.TABS]: state.tabs });
      renderList();
      showToast(`Imported ${incoming.length} new tabs.`);
    } catch {
      showToast('Failed to parse JSON.');
    }
  });

  btnClear.addEventListener('click', async () => {
    if (state.tabs.length === 0) {
      showToast('Vault is already empty.');
      return;
    }
    if (!state.clearArmed) {
      state.clearArmed = true;
      btnClear.textContent = 'Confirm?';
      btnClear.classList.add('is-confirm');
      if (state.clearTimer) clearTimeout(state.clearTimer);
      state.clearTimer = setTimeout(() => {
        state.clearArmed = false;
        btnClear.textContent = 'Clear';
        btnClear.classList.remove('is-confirm');
      }, 3200);
      return;
    }
    state.clearArmed = false;
    if (state.clearTimer) clearTimeout(state.clearTimer);
    btnClear.textContent = 'Clear';
    btnClear.classList.remove('is-confirm');
    state.tabs = [];
    state.editingId = null;
    await storageSet({ [STORAGE_KEYS.TABS]: [] });
    renderList();
    showToast('Vault cleared.');
  });

  /* ---------- Runtime Messages & Storage Sync ---------- */

  api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'TOGGLE_VAULT') {
      if (!state.visible) {
        state.visible = true;
        state.minimized = false;
      } else if (state.minimized) {
        state.minimized = false;
      } else {
        state.visible = false;
      }
      renderVisibility();
      persistUiState();
      if (typeof sendResponse === 'function') {
        sendResponse({ ok: true, visible: state.visible });
      }
      return false;
    }
    return false;
  });

  if (api.storage?.onChanged) {
    api.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return;
      if (changes[STORAGE_KEYS.TABS]) {
        state.tabs = Array.isArray(changes[STORAGE_KEYS.TABS].newValue)
          ? changes[STORAGE_KEYS.TABS].newValue
          : [];
        renderList();
      }
      if (changes[STORAGE_KEYS.MODE]) {
        state.mode = changes[STORAGE_KEYS.MODE].newValue === 'keep' ? 'keep' : 'pop';
        syncModeUI();
      }
    });
  }

  /* ---------- Boot ---------- */

  storageGet([STORAGE_KEYS.TABS, STORAGE_KEYS.MODE, STORAGE_KEYS.UI])
    .then((data) => {
      state.tabs = Array.isArray(data?.[STORAGE_KEYS.TABS]) ? data[STORAGE_KEYS.TABS] : [];
      state.mode = data?.[STORAGE_KEYS.MODE] === 'keep' ? 'keep' : 'pop';
      const ui = data?.[STORAGE_KEYS.UI];
      if (ui && typeof ui === 'object') {
        state.visible = Boolean(ui.visible);
        state.minimized = Boolean(ui.minimized);
        if (ui.pos && typeof ui.pos.x === 'number' && typeof ui.pos.y === 'number') {
          state.pos = { x: ui.pos.x, y: ui.pos.y };
        }
      }
      syncModeUI();
      renderList();
      if (state.visible) {
        renderVisibility();
      }
    })
    .catch(() => {});
})();
