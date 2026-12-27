/**
 * TabVault — Zero-RAM Vertical Tab Manager for Developers
 * Pure vanilla JavaScript using cross-browser WebExtensions APIs.
 */

const api = globalThis.browser ?? globalThis.chrome;

const STORAGE_KEYS = {
  TABS: 'tabvault_tabs',
  MODE: 'tabvault_mode',
};

const VALID_TAGS = ['Code', 'Docs', 'Local', 'Cloud', 'Other'];

const state = {
  tabs: [],
  mode: 'pop', // 'pop' | 'keep'
  activeFilter: 'All',
  searchQuery: '',
  editingId: null,
  clearArmed: false,
  clearTimer: null,
  toastTimer: null,
};

// DOM References
const els = {
  vaultCount: document.getElementById('vault-count'),
  modePop: document.getElementById('mode-pop'),
  modeKeep: document.getElementById('mode-keep'),
  btnStashAll: document.getElementById('btn-stash-all'),
  btnStashCurrent: document.getElementById('btn-stash-current'),
  btnFreezeRam: document.getElementById('btn-freeze-ram'),
  searchInput: document.getElementById('search-input'),
  searchClear: document.getElementById('search-clear'),
  filterPills: document.getElementById('filter-pills'),
  toast: document.getElementById('toast'),
  vaultList: document.getElementById('vault-list'),
  ramCounter: document.getElementById('ram-counter'),
  btnCopyMd: document.getElementById('btn-copy-md'),
  btnExportJson: document.getElementById('btn-export-json'),
  btnImportJson: document.getElementById('btn-import-json'),
  btnClear: document.getElementById('btn-clear'),
  importFileInput: document.getElementById('import-file-input'),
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
      // Fallback for strict promise-only implementations (e.g. Firefox browser.*).
      try {
        Promise.resolve(target[method](...args)).then(resolve, reject);
      } catch (err) {
        reject(err);
      }
    }
  });
}

async function storageGet(keys) {
  return callApi(api.storage.local, 'get', keys);
}

async function storageSet(items) {
  return callApi(api.storage.local, 'set', items);
}

async function tabsQuery(queryInfo) {
  return callApi(api.tabs, 'query', queryInfo);
}

async function tabsCreate(createProperties) {
  return callApi(api.tabs, 'create', createProperties);
}

async function tabsRemove(tabIds) {
  return callApi(api.tabs, 'remove', tabIds);
}

async function tabsDiscard(tabId) {
  return callApi(api.tabs, 'discard', tabId);
}

/* ---------- URL, Tag & Deduplication Helpers ---------- */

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

  // Local servers & LAN dev environments
  if (
    isLocalhostUrl(url) ||
    host.endsWith('.local') ||
    host.endsWith('.test') ||
    /^192\.168\./.test(host) ||
    /^10\./.test(host)
  ) {
    return 'Local';
  }

  // Cloud infrastructure, hosting, observability & databases
  const cloudHosts = [
    'console.aws.amazon.com',
    'aws.amazon.com',
    'console.cloud.google.com',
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

  // Code repositories, packages, sandboxes & Q&A
  const codeHosts = [
    'github.com',
    'gist.github.com',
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

  // Documentation, specs & reference guides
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
    'webpack.js.org',
    'w3.org',
    'ietf.org',
  ];
  if (
    docsHosts.some((d) => host === d || host.endsWith('.' + d)) ||
    host.startsWith('docs.') ||
    host.startsWith('doc.') ||
    host.startsWith('developer.') ||
    pathname.startsWith('/docs') ||
    pathname.includes('/documentation') ||
    pathname.includes('/reference/') ||
    /\bdocs\b|\bdocumentation\b|\bapi reference\b/i.test(title)
  ) {
    return 'Docs';
  }

  return 'Other';
}

function normalizeUrl(url) {
  try {
    const parsed = new URL(url);
    parsed.hash = parsed.hash || '';
    return parsed.toString();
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

function createVaultEntry(tab) {
  const url = normalizeUrl(tab.url);
  const title = (tab.title || '').trim() || parseHostname(url) || url;
  return {
    id: createId(),
    title,
    url,
    favIconUrl: typeof tab.favIconUrl === 'string' && !tab.favIconUrl.startsWith('chrome://') ? tab.favIconUrl : '',
    tag: VALID_TAGS.includes(tab.tag) ? tab.tag : detectTag(url, title),
    note: typeof tab.note === 'string' ? tab.note.trim() : '',
    savedAt: typeof tab.savedAt === 'number' ? tab.savedAt : Date.now(),
  };
}

function mergeEntries(existingList, incomingEntries) {
  const byUrl = new Map();
  for (const item of existingList) {
    byUrl.set(normalizeUrl(item.url), item);
  }

  let addedCount = 0;
  const freshEntries = [];

  for (const raw of incomingEntries) {
    const url = normalizeUrl(raw.url);
    if (!isHttpUrl(url)) continue;

    const existing = byUrl.get(url);
    if (existing) {
      // Preserve existing note if incoming note is empty.
      existing.title = (raw.title || existing.title).trim();
      if (raw.favIconUrl) existing.favIconUrl = raw.favIconUrl;
      if (raw.note && !existing.note) existing.note = raw.note.trim();
      continue;
    }

    const entry = createVaultEntry({ ...raw, url });
    byUrl.set(url, entry);
    freshEntries.push(entry);
    addedCount += 1;
  }

  return {
    merged: [...freshEntries, ...existingList],
    addedCount,
  };
}

/* ---------- Persistence ---------- */

async function loadState() {
  try {
    const data = await storageGet([STORAGE_KEYS.TABS, STORAGE_KEYS.MODE]);
    state.tabs = Array.isArray(data?.[STORAGE_KEYS.TABS]) ? data[STORAGE_KEYS.TABS] : [];
    state.mode = data?.[STORAGE_KEYS.MODE] === 'keep' ? 'keep' : 'pop';
  } catch {
    state.tabs = [];
    state.mode = 'pop';
  }
  syncModeUI();
  render();
}

async function saveTabs() {
  await storageSet({ [STORAGE_KEYS.TABS]: state.tabs });
}

async function saveMode(mode) {
  state.mode = mode === 'keep' ? 'keep' : 'pop';
  syncModeUI();
  await storageSet({ [STORAGE_KEYS.MODE]: state.mode });
}

/* ---------- Toast Feedback ---------- */

function showToast(message, isError = false) {
  if (state.toastTimer) {
    clearTimeout(state.toastTimer);
  }
  els.toast.textContent = message;
  els.toast.classList.toggle('is-error', isError);
  els.toast.hidden = false;

  state.toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

/* ---------- Core Extension Workflows ---------- */

async function handleStashAll() {
  try {
    const allTabs = await tabsQuery({ currentWindow: true });
    const eligible = allTabs.filter((tab) => {
      if (!tab || typeof tab.id !== 'number') return false;
      if (tab.pinned) return false;
      if (tab.audible) return false;
      if (!isHttpUrl(tab.url)) return false;
      if (isLocalhostUrl(tab.url)) return false;
      return true;
    });

    if (eligible.length === 0) {
      showToast('No eligible tabs to stash (pinned, audible, and localhost tabs are skipped).');
      return;
    }

    const { merged, addedCount } = mergeEntries(state.tabs, eligible);
    state.tabs = merged;
    await saveTabs();

    // Ensure at least 1 tab remains open in the window before closing stashed tabs.
    const tabIdsToClose = eligible.map((t) => t.id);
    if (tabIdsToClose.length >= allTabs.length) {
      await tabsCreate({ active: true });
    }

    await tabsRemove(tabIdsToClose);
    render();

    const duplicateCount = eligible.length - addedCount;
    const summary =
      duplicateCount > 0
        ? `Stashed ${addedCount} new tab${addedCount === 1 ? '' : 's'} (${duplicateCount} already saved) and closed ${eligible.length}.`
        : `Stashed & closed ${eligible.length} tab${eligible.length === 1 ? '' : 's'} (0 MB RAM).`;
    showToast(summary);
  } catch (err) {
    showToast(`Stash failed: ${err.message}`, true);
  }
}

async function handleStashCurrent() {
  try {
    const [activeTab] = await tabsQuery({ active: true, currentWindow: true });
    if (!activeTab || typeof activeTab.id !== 'number') {
      showToast('No active tab found.', true);
      return;
    }

    if (!isHttpUrl(activeTab.url)) {
      showToast('Cannot stash internal browser pages.', true);
      return;
    }

    const allTabs = await tabsQuery({ currentWindow: true });
    const { merged, addedCount } = mergeEntries(state.tabs, [activeTab]);
    state.tabs = merged;
    await saveTabs();

    if (allTabs.length <= 1) {
      await tabsCreate({ active: true });
    }

    await tabsRemove(activeTab.id);
    render();

    showToast(addedCount > 0 ? 'Stashed and closed current tab.' : 'Tab already in vault — closed duplicate.');
  } catch (err) {
    showToast(`Could not stash current tab: ${err.message}`, true);
  }
}

async function handleFreezeRam() {
  try {
    const allTabs = await tabsQuery({ currentWindow: true });
    const targets = allTabs.filter((tab) => {
      if (!tab || typeof tab.id !== 'number') return false;
      if (tab.active) return false;
      if (tab.pinned) return false;
      if (tab.audible) return false;
      if (tab.discarded) return false;
      if (!isHttpUrl(tab.url)) return false;
      return true;
    });

    if (targets.length === 0) {
      showToast('All eligible inactive tabs are already frozen.');
      return;
    }

    let frozenCount = 0;
    for (const tab of targets) {
      try {
        await tabsDiscard(tab.id);
        frozenCount += 1;
      } catch {
        // Skip tabs that the browser refuses to discard.
      }
    }

    showToast(`Froze ${frozenCount} inactive tab${frozenCount === 1 ? '' : 's'} to 0 MB RAM.`);
  } catch (err) {
    showToast(`Freeze RAM failed: ${err.message}`, true);
  }
}

async function handleOpenCard(entry) {
  try {
    await tabsCreate({ url: entry.url, active: true });
    if (state.mode === 'pop') {
      state.tabs = state.tabs.filter((item) => item.id !== entry.id);
      await saveTabs();
      render();
    }
  } catch (err) {
    showToast(`Could not open tab: ${err.message}`, true);
  }
}

async function handleDeleteCard(id) {
  state.tabs = state.tabs.filter((item) => item.id !== id);
  if (state.editingId === id) {
    state.editingId = null;
  }
  await saveTabs();
  render();
}

async function handleSaveNote(id, nextNote) {
  const target = state.tabs.find((item) => item.id === id);
  if (target) {
    target.note = nextNote.trim();
    await saveTabs();
  }
  state.editingId = null;
  render();
}

/* ---------- Export / Import / Clear ---------- */

async function handleCopyMarkdown() {
  const list = getFilteredTabs();
  if (list.length === 0) {
    showToast('No tabs to copy.', true);
    return;
  }

  const lines = list.map((item) => {
    const safeTitle = item.title.replace(/\[/g, '\\[').replace(/\]/g, '\\]');
    const noteSuffix = item.note ? ` — ${item.note}` : '';
    return `- [ ] [${safeTitle}](${item.url}) (${item.tag})${noteSuffix}`;
  });
  const markdown = lines.join('\n');

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(markdown);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    showToast(`Copied ${list.length} tab${list.length === 1 ? '' : 's'} as Markdown.`);
  } catch {
    showToast('Clipboard write blocked by browser.', true);
  }
}

function handleExportJson() {
  if (state.tabs.length === 0) {
    showToast('Vault is empty — nothing to export.', true);
    return;
  }

  const payload = {
    app: 'TabVault',
    version: 1,
    exportedAt: new Date().toISOString(),
    tabs: state.tabs,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `tabvault-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast(`Exported ${state.tabs.length} tabs to JSON.`);
}

async function handleImportFile(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const rawTabs = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.tabs) ? parsed.tabs : null;

    if (!rawTabs) {
      showToast('Invalid TabVault JSON format.', true);
      return;
    }

    const { merged, addedCount } = mergeEntries(state.tabs, rawTabs);
    state.tabs = merged;
    await saveTabs();
    render();
    showToast(`Imported ${addedCount} new tab${addedCount === 1 ? '' : 's'}.`);
  } catch {
    showToast('Failed to read JSON file.', true);
  }
}

async function handleClearVault() {
  if (state.tabs.length === 0) {
    showToast('Vault is already empty.');
    return;
  }

  if (!state.clearArmed) {
    state.clearArmed = true;
    els.btnClear.textContent = 'Confirm?';
    els.btnClear.classList.add('footer-btn--confirm');

    if (state.clearTimer) clearTimeout(state.clearTimer);
    state.clearTimer = setTimeout(() => {
      resetClearButton();
    }, 3500);
    return;
  }

  resetClearButton();
  state.tabs = [];
  state.editingId = null;
  await saveTabs();
  render();
  showToast('Vault cleared.');
}

function resetClearButton() {
  state.clearArmed = false;
  if (state.clearTimer) {
    clearTimeout(state.clearTimer);
    state.clearTimer = null;
  }
  els.btnClear.textContent = 'Clear';
  els.btnClear.classList.remove('footer-btn--confirm');
}

/* ---------- Filtering & Rendering ---------- */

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

function syncModeUI() {
  els.modePop.classList.toggle('is-active', state.mode === 'pop');
  els.modeKeep.classList.toggle('is-active', state.mode === 'keep');
  els.modePop.setAttribute('aria-pressed', String(state.mode === 'pop'));
  els.modeKeep.setAttribute('aria-pressed', String(state.mode === 'keep'));
}

function createIconSvg(type) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '13');
  svg.setAttribute('height', '13');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  if (type === 'note') {
    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('d', 'M12 20h9');
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z');
    svg.append(path1, path2);
  } else {
    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('d', 'M18 6 6 18');
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'm6 6 12 12');
    svg.append(path1, path2);
  }
  return svg;
}

function buildFaviconElement(entry, domain) {
  const wrap = document.createElement('div');
  wrap.className = 'tab-favicon-wrap';

  const renderFallback = () => {
    wrap.textContent = '';
    const fallback = document.createElement('span');
    fallback.className = 'tab-favicon-fallback';
    fallback.textContent = (domain.replace(/^www\./, '')[0] || entry.title[0] || 'T').toUpperCase();
    wrap.appendChild(fallback);
  };

  if (entry.favIconUrl && isHttpUrl(entry.favIconUrl)) {
    const img = document.createElement('img');
    img.className = 'tab-favicon';
    img.src = entry.favIconUrl;
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', renderFallback, { once: true });
    wrap.appendChild(img);
  } else {
    renderFallback();
  }

  return wrap;
}

function buildTabCard(entry) {
  const domain = parseHostname(entry.url) || entry.url;
  const isEditing = state.editingId === entry.id;

  const card = document.createElement('article');
  card.className = 'tab-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Open ${entry.title}`);

  card.addEventListener('click', () => {
    if (state.editingId === entry.id) return;
    handleOpenCard(entry);
  });

  card.addEventListener('keydown', (e) => {
    if (e.target !== card) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpenCard(entry);
    }
  });

  const topRow = document.createElement('div');
  topRow.className = 'tab-card-top';

  const faviconEl = buildFaviconElement(entry, domain);

  const body = document.createElement('div');
  body.className = 'tab-body';

  const titleEl = document.createElement('div');
  titleEl.className = 'tab-title';
  titleEl.textContent = entry.title;
  titleEl.title = entry.title;

  const meta = document.createElement('div');
  meta.className = 'tab-meta';

  const tagEl = document.createElement('span');
  tagEl.className = `tab-tag tab-tag--${VALID_TAGS.includes(entry.tag) ? entry.tag : 'Other'}`;
  tagEl.textContent = entry.tag;

  const domainEl = document.createElement('span');
  domainEl.className = 'tab-domain';
  domainEl.textContent = domain;
  domainEl.title = entry.url;

  meta.append(tagEl, domainEl);
  body.append(titleEl, meta);

  const actions = document.createElement('div');
  actions.className = 'tab-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'card-action-btn';
  editBtn.title = entry.note ? 'Edit dev note' : 'Add dev note';
  editBtn.setAttribute('aria-label', editBtn.title);
  editBtn.appendChild(createIconSvg('note'));
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    state.editingId = isEditing ? null : entry.id;
    render();
  });

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'card-action-btn card-action-btn--delete';
  delBtn.title = 'Remove from vault';
  delBtn.setAttribute('aria-label', 'Remove from vault');
  delBtn.appendChild(createIconSvg('delete'));
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleDeleteCard(entry.id);
  });

  actions.append(editBtn, delBtn);
  topRow.append(faviconEl, body, actions);
  card.appendChild(topRow);

  if (isEditing) {
    const editor = document.createElement('form');
    editor.className = 'tab-note-editor';
    editor.addEventListener('click', (e) => e.stopPropagation());
    editor.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSaveNote(entry.id, input.value);
    });

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'note-input';
    input.value = entry.note || '';
    input.placeholder = '1-line dev note (e.g. PR #42 auth fix)';
    input.maxLength = 140;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        state.editingId = null;
        render();
      }
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.className = 'note-save-btn';
    saveBtn.textContent = 'Save';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'note-cancel-btn';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => {
      state.editingId = null;
      render();
    });

    editor.append(input, saveBtn, cancelBtn);
    card.appendChild(editor);

    queueMicrotask(() => {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
  } else if (entry.note) {
    const noteBadge = document.createElement('div');
    noteBadge.className = 'tab-note-badge';
    noteBadge.textContent = entry.note;
    noteBadge.title = entry.note;
    card.appendChild(noteBadge);
  }

  return card;
}

function render() {
  const total = state.tabs.length;
  els.vaultCount.textContent = String(total);
  els.ramCounter.textContent = `${total} ${total === 1 ? 'tab' : 'tabs'} parked at 0 MB RAM`;
  els.searchClear.hidden = state.searchQuery.length === 0;

  const filtered = getFilteredTabs();
  els.vaultList.textContent = '';

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';

    const title = document.createElement('div');
    title.className = 'empty-title';

    const desc = document.createElement('div');
    desc.className = 'empty-desc';

    if (total === 0) {
      title.textContent = 'Your vault is empty';
      desc.textContent = 'Click "+ Stash All" or "+ Current" to park open tabs at 0 MB RAM.';
    } else {
      title.textContent = 'No matching tabs';
      desc.textContent = 'Try clearing your search query or switching category filters.';
    }

    empty.append(title, desc);
    els.vaultList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const entry of filtered) {
    fragment.appendChild(buildTabCard(entry));
  }
  els.vaultList.appendChild(fragment);
}

/* ---------- Event Listeners ---------- */

els.modePop.addEventListener('click', () => saveMode('pop'));
els.modeKeep.addEventListener('click', () => saveMode('keep'));

els.btnStashAll.addEventListener('click', handleStashAll);
els.btnStashCurrent.addEventListener('click', handleStashCurrent);
els.btnFreezeRam.addEventListener('click', handleFreezeRam);

els.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  render();
});

els.searchClear.addEventListener('click', () => {
  state.searchQuery = '';
  els.searchInput.value = '';
  els.searchInput.focus();
  render();
});

els.filterPills.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill');
  if (!btn) return;
  const nextFilter = btn.dataset.filter || 'All';
  state.activeFilter = nextFilter;

  for (const pill of els.filterPills.querySelectorAll('.pill')) {
    const active = pill.dataset.filter === nextFilter;
    pill.classList.toggle('is-active', active);
    pill.setAttribute('aria-selected', String(active));
  }
  render();
});

els.btnCopyMd.addEventListener('click', handleCopyMarkdown);
els.btnExportJson.addEventListener('click', handleExportJson);
els.btnImportJson.addEventListener('click', () => els.importFileInput.click());
els.importFileInput.addEventListener('change', handleImportFile);
els.btnClear.addEventListener('click', handleClearVault);

// Keep sidebar synchronized if another window modifies storage.
if (api?.storage?.onChanged) {
  api.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes[STORAGE_KEYS.TABS]) {
      state.tabs = Array.isArray(changes[STORAGE_KEYS.TABS].newValue)
        ? changes[STORAGE_KEYS.TABS].newValue
        : [];
      render();
    }
    if (changes[STORAGE_KEYS.MODE]) {
      state.mode = changes[STORAGE_KEYS.MODE].newValue === 'keep' ? 'keep' : 'pop';
      syncModeUI();
    }
  });
}

// Initialize
loadState();
