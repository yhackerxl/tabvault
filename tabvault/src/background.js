/**
 * TabVault v1.1.0 — Cross-Browser Background Script / Service Worker
 * Handles STASH_TABS, FREEZE_TABS, OPEN_TAB, and TOGGLE_VAULT with restricted-page fallback.
 */

const api = globalThis.browser ?? globalThis.chrome;

const STORAGE_KEYS = {
  TABS: 'tabvault_tabs',
};

const VALID_TAGS = ['Code', 'Docs', 'Local', 'Cloud', 'Other'];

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

function isLocalhostUrl(url) {
  const host = parseHostname(url);
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '[::1]' ||
    host === '::1' ||
    host.endsWith('.localhost')
  );
}

function normalizeUrl(url) {
  try {
    return new URL(url).toString();
  } catch {
    return String(url || '').trim();
  }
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
    isLocalhostUrl(url) ||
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

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tv_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function mergeEntries(existingList, incomingTabs) {
  const byUrl = new Map();
  for (const item of existingList) {
    byUrl.set(normalizeUrl(item.url), item);
  }

  let addedCount = 0;
  const freshEntries = [];

  for (const tab of incomingTabs) {
    const url = normalizeUrl(tab.url);
    if (!isHttpUrl(url)) continue;

    const existing = byUrl.get(url);
    if (existing) {
      existing.title = (tab.title || existing.title).trim();
      if (tab.favIconUrl && isHttpUrl(tab.favIconUrl)) {
        existing.favIconUrl = tab.favIconUrl;
      }
      continue;
    }

    const title = (tab.title || '').trim() || parseHostname(url) || url;
    const entry = {
      id: createId(),
      title,
      url,
      favIconUrl: isHttpUrl(tab.favIconUrl) ? tab.favIconUrl : '',
      tag: VALID_TAGS.includes(tab.tag) ? tab.tag : detectTag(url, title),
      note: '',
      savedAt: Date.now(),
    };
    byUrl.set(url, entry);
    freshEntries.push(entry);
    addedCount += 1;
  }

  return {
    merged: [...freshEntries, ...existingList],
    addedCount,
  };
}

/* ---------- Core Background Operations ---------- */

async function handleStashTabs(scope) {
  const allTabs = await callApi(api.tabs, 'query', { currentWindow: true });

  const targets =
    scope === 'current'
      ? allTabs.filter((t) => t.active && typeof t.id === 'number' && isHttpUrl(t.url))
      : allTabs.filter(
          (t) =>
            typeof t.id === 'number' &&
            !t.pinned &&
            !t.audible &&
            isHttpUrl(t.url) &&
            !isLocalhostUrl(t.url)
        );

  if (targets.length === 0) {
    return {
      ok: false,
      addedCount: 0,
      closedCount: 0,
      message:
        scope === 'current'
          ? 'Cannot stash internal browser pages.'
          : 'No eligible tabs (pinned, audible, and localhost skipped).',
    };
  }

  const data = await callApi(api.storage.local, 'get', [STORAGE_KEYS.TABS]);
  const existing = Array.isArray(data?.[STORAGE_KEYS.TABS]) ? data[STORAGE_KEYS.TABS] : [];
  const { merged, addedCount } = mergeEntries(existing, targets);

  await callApi(api.storage.local, 'set', { [STORAGE_KEYS.TABS]: merged });

  const idsToClose = targets.map((t) => t.id);
  if (idsToClose.length >= allTabs.length) {
    await callApi(api.tabs, 'create', { active: true });
  }
  await callApi(api.tabs, 'remove', idsToClose);

  const duplicateCount = targets.length - addedCount;
  const message =
    scope === 'current'
      ? addedCount > 0
        ? 'Stashed and closed current tab.'
        : 'Tab already in vault — closed duplicate.'
      : duplicateCount > 0
        ? `Stashed ${addedCount} new (${duplicateCount} duplicates) and closed ${targets.length}.`
        : `Stashed & closed ${targets.length} ${targets.length === 1 ? 'tab' : 'tabs'} (0 MB RAM).`;

  return { ok: true, addedCount, closedCount: targets.length, message };
}

async function handleFreezeTabs() {
  const allTabs = await callApi(api.tabs, 'query', { currentWindow: true });
  const targets = allTabs.filter(
    (t) =>
      typeof t.id === 'number' &&
      !t.active &&
      !t.pinned &&
      !t.audible &&
      !t.discarded &&
      isHttpUrl(t.url)
  );

  if (targets.length === 0) {
    return { ok: true, frozenCount: 0, message: 'All eligible inactive tabs already frozen.' };
  }

  let frozenCount = 0;
  for (const tab of targets) {
    try {
      await callApi(api.tabs, 'discard', tab.id);
      frozenCount += 1;
    } catch {
      // Skip tabs the browser refuses to discard.
    }
  }

  return {
    ok: true,
    frozenCount,
    message: `Froze ${frozenCount} inactive ${frozenCount === 1 ? 'tab' : 'tabs'} to 0 MB RAM.`,
  };
}

async function handleOpenTab(msg) {
  if (!isHttpUrl(msg.url)) {
    return { ok: false, message: 'Invalid URL.' };
  }

  await callApi(api.tabs, 'create', { url: msg.url, active: true });

  if (msg.mode === 'pop' && msg.id) {
    const data = await callApi(api.storage.local, 'get', [STORAGE_KEYS.TABS]);
    const existing = Array.isArray(data?.[STORAGE_KEYS.TABS]) ? data[STORAGE_KEYS.TABS] : [];
    const next = existing.filter((item) => item.id !== msg.id);
    await callApi(api.storage.local, 'set', { [STORAGE_KEYS.TABS]: next });
  }

  return { ok: true };
}

async function openFallbackVaultPage() {
  const fallbackUrl = api.runtime.getURL('sidebar.html');
  const existing = await callApi(api.tabs, 'query', { url: fallbackUrl }).catch(() => []);
  if (Array.isArray(existing) && existing.length > 0 && typeof existing[0].id === 'number') {
    await callApi(api.tabs, 'update', existing[0].id, { active: true });
    return;
  }
  await callApi(api.tabs, 'create', { url: fallbackUrl, active: true });
}

async function toggleVaultInActiveTab(tabArg) {
  let targetTab = tabArg;
  if (!targetTab || typeof targetTab.id !== 'number') {
    const [active] = await callApi(api.tabs, 'query', { active: true, currentWindow: true });
    targetTab = active;
  }

  // Fallback to standalone sidebar.html on restricted pages (about:, chrome://, edge://, etc.)
  if (!targetTab || typeof targetTab.id !== 'number' || !isHttpUrl(targetTab.url)) {
    await openFallbackVaultPage();
    return;
  }

  try {
    await callApi(api.tabs, 'sendMessage', targetTab.id, { type: 'TOGGLE_VAULT' });
  } catch {
    // Content script unavailable on restricted or un-injected tab; open fallback UI.
    await openFallbackVaultPage();
  }
}

/* ---------- Listeners ---------- */

api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return false;

  if (msg.type === 'STASH_TABS') {
    handleStashTabs(msg.scope === 'current' ? 'current' : 'all')
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, message: err.message }));
    return true;
  }

  if (msg.type === 'FREEZE_TABS') {
    handleFreezeTabs()
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, message: err.message }));
    return true;
  }

  if (msg.type === 'OPEN_TAB') {
    handleOpenTab(msg)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, message: err.message }));
    return true;
  }

  return false;
});

if (api.action?.onClicked) {
  api.action.onClicked.addListener((tab) => {
    toggleVaultInActiveTab(tab).catch(() => {});
  });
}

if (api.commands?.onCommand) {
  api.commands.onCommand.addListener((command) => {
    if (command === 'toggle-vault') {
      toggleVaultInActiveTab().catch(() => {});
    }
  });
}
