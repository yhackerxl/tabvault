import React, { useEffect, useRef, useState } from 'react';
import {
  Pin,
  Volume2,
  Snowflake,
  Plus,
  RotateCcw,
  X,
  Minus,
  Search,
  Lock,
  Layers,
} from 'lucide-react';

export interface SimTab {
  id: number;
  title: string;
  url: string;
  active: boolean;
  pinned: boolean;
  audible: boolean;
  discarded: boolean;
  ramMb: number;
}

type CategoryTag = 'Code' | 'Docs' | 'Local' | 'Cloud' | 'Other';

interface VaultEntry {
  id: string;
  title: string;
  url: string;
  tag: CategoryTag;
  note: string;
  savedAt: number;
}

const VALID_TAGS: CategoryTag[] = ['Code', 'Docs', 'Local', 'Cloud', 'Other'];

const INITIAL_TABS: SimTab[] = [
  {
    id: 1,
    title: 'Mail — Engineering Alerts',
    url: 'https://mail.google.com/mail/u/0/#inbox',
    active: false,
    pinned: true,
    audible: false,
    discarded: false,
    ramMb: 145,
  },
  {
    id: 2,
    title: 'PR #418: Migrate worker queue to zero-copy buffers · acme/core',
    url: 'https://github.com/acme/core/pull/418',
    active: true,
    pinned: false,
    audible: false,
    discarded: false,
    ramMb: 162,
  },
  {
    id: 3,
    title: 'TabVault Dev Server — localhost:3000',
    url: 'http://localhost:3000/dashboard',
    active: false,
    pinned: false,
    audible: false,
    discarded: false,
    ramMb: 128,
  },
  {
    id: 4,
    title: 'Lo-Fi Coding Radio — Live Stream',
    url: 'https://music.youtube.com/watch?v=jfKfPfyJRdk',
    active: false,
    pinned: false,
    audible: true,
    discarded: false,
    ramMb: 184,
  },
  {
    id: 5,
    title: 'tabs.discard() — Mozilla Developer Network',
    url: 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs/discard',
    active: false,
    pinned: false,
    audible: false,
    discarded: false,
    ramMb: 118,
  },
  {
    id: 6,
    title: 'CloudWatch Logs — prod-api-gateway-eu-west',
    url: 'https://console.aws.amazon.com/cloudwatch/home?region=eu-west-1',
    active: false,
    pinned: false,
    audible: false,
    discarded: false,
    ramMb: 215,
  },
  {
    id: 7,
    title: 'TypeScript 5.8 Release Notes — Documentation',
    url: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html',
    active: false,
    pinned: false,
    audible: false,
    discarded: false,
    ramMb: 96,
  },
  {
    id: 8,
    title: 'Production Deployments — Vercel Dashboard',
    url: 'https://vercel.com/acme-team/api-edge/deployments',
    active: false,
    pinned: false,
    audible: false,
    discarded: false,
    ramMb: 152,
  },
];

const SIM_VAULT_KEY = 'tabvault_sim_vault_v11';
const SIM_POS_KEY = 'tabvault_sim_pos_v11';

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return url;
  }
}

function isLocalhostUrl(url: string): boolean {
  const host = getHostname(url);
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '[::1]' ||
    host.endsWith('.localhost')
  );
}

function detectTag(url: string, title = ''): CategoryTag {
  const host = getHostname(url);
  if (isLocalhostUrl(url) || host.endsWith('.local') || host.endsWith('.test')) {
    return 'Local';
  }
  if (
    ['aws.amazon.com', 'cloud.google.com', 'vercel.com', 'cloudflare.com', 'supabase.com', 'netlify.com'].some(
      (d) => host === d || host.endsWith('.' + d)
    )
  ) {
    return 'Cloud';
  }
  if (
    ['github.com', 'gitlab.com', 'stackoverflow.com', 'npmjs.com', 'crates.io'].some(
      (d) => host === d || host.endsWith('.' + d)
    )
  ) {
    return 'Code';
  }
  if (
    ['developer.mozilla.org', 'typescriptlang.org', 'react.dev', 'nodejs.org', 'devdocs.io'].some(
      (d) => host === d || host.endsWith('.' + d)
    ) ||
    host.startsWith('docs.') ||
    url.includes('/docs') ||
    /\bdocs\b|\bdocumentation\b/i.test(title)
  ) {
    return 'Docs';
  }
  return 'Other';
}

function loadSavedVault(): VaultEntry[] {
  try {
    const raw = localStorage.getItem(SIM_VAULT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedPos(): { x: number; y: number } | null {
  try {
    const raw = localStorage.getItem(SIM_POS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
      return { x: parsed.x, y: parsed.y };
    }
    return null;
  } catch {
    return null;
  }
}

export function ExtensionSimulator() {
  const [tabs, setTabs] = useState<SimTab[]>(() => INITIAL_TABS);
  const [vault, setVault] = useState<VaultEntry[]>(() => loadSavedVault());
  const [mode, setMode] = useState<'pop' | 'keep'>('pop');
  const [activeFilter, setActiveFilter] = useState<'All' | CategoryTag>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [clearArmed, setClearArmed] = useState(false);

  const [widgetVisible, setWidgetVisible] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(() => loadSavedPos());
  const [dragging, setDragging] = useState(false);

  const [newTabUrl, setNewTabUrl] = useState('');
  const [newTabTitle, setNewTabTitle] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [lastEvent, setLastEvent] = useState(
    'Drag the floating glass widget over the tab rows, click "−" to minimize to a pill, or press Alt+V.'
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const widgetRef = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef<number>(100);
  const toastTimerRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    isPill: boolean;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    isPill: false,
  });

  // Persist vault items
  useEffect(() => {
    try {
      localStorage.setItem(SIM_VAULT_KEY, JSON.stringify(vault));
    } catch {
      // Ignore quota errors
    }
  }, [vault]);

  // Persist widget position
  useEffect(() => {
    if (!pos) return;
    try {
      localStorage.setItem(SIM_POS_KEY, JSON.stringify(pos));
    } catch {
      // Ignore quota errors
    }
  }, [pos]);

  // Clamp floating widget inside simulated viewport on mount / resize / mode toggle
  const clampToViewport = (x: number, y: number, isMinimizedState: boolean) => {
    const vp = viewportRef.current;
    if (!vp) return { x: Math.max(12, x), y: Math.max(12, y) };
    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const elW = widgetRef.current?.offsetWidth || (isMinimizedState ? 132 : Math.min(300, vpW - 24));
    const elH = widgetRef.current?.offsetHeight || (isMinimizedState ? 34 : Math.min(440, vpH - 24));
    return {
      x: Math.round(Math.min(Math.max(12, x), Math.max(12, vpW - elW - 12))),
      y: Math.round(Math.min(Math.max(12, y), Math.max(12, vpH - elH - 12))),
    };
  };

  useEffect(() => {
    const updateInitialOrClamp = () => {
      const vp = viewportRef.current;
      if (!vp) return;
      setPos((prev) => {
        if (!prev) {
          const defaultX = Math.max(12, vp.clientWidth - Math.min(300, vp.clientWidth - 24) - 20);
          return clampToViewport(defaultX, 20, minimized);
        }
        return clampToViewport(prev.x, prev.y, minimized);
      });
    };
    const raf = requestAnimationFrame(updateInitialOrClamp);
    window.addEventListener('resize', updateInitialOrClamp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateInitialOrClamp);
    };
  }, [minimized, widgetVisible]);

  // Keyboard Alt+V toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setWidgetVisible((vis) => {
          if (!vis) {
            setMinimized(false);
            return true;
          }
          if (minimized) {
            setMinimized(false);
            return true;
          }
          return false;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [minimized]);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    setLastEvent(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  };

  /* ---------- Pointer Dragging ---------- */

  const handleDragStart = (e: React.PointerEvent, isPill: boolean) => {
    if (e.button !== 0) return;
    if (!isPill && (e.target as HTMLElement).closest('button')) return;

    const currentPos = pos ?? { x: 16, y: 16 };
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: currentPos.x,
      originY: currentPos.y,
      isPill,
    };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    if (Math.hypot(dx, dy) >= 4) {
      ds.moved = true;
    }
    setPos(clampToViewport(ds.originX + dx, ds.originY + dy, ds.isPill));
  };

  const handleDragEnd = (e: React.PointerEvent) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    ds.active = false;
    setDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if released
    }

    if (ds.isPill && !ds.moved) {
      setMinimized(false);
    }
  };

  /* ---------- Vault Actions ---------- */

  const mergeIntoVault = (incoming: SimTab[]) => {
    const existingUrls = new Set(vault.map((v) => v.url));
    const added: VaultEntry[] = [];
    for (const tab of incoming) {
      if (existingUrls.has(tab.url)) continue;
      existingUrls.add(tab.url);
      added.push({
        id: `tv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: tab.title,
        url: tab.url,
        tag: detectTag(tab.url, tab.title),
        note: '',
        savedAt: Date.now(),
      });
    }
    setVault((prev) => [...added, ...prev]);
    return added.length;
  };

  const handleStashAll = () => {
    const eligible = tabs.filter(
      (t) => !t.pinned && !t.audible && !isLocalhostUrl(t.url) && /^https?:\/\//i.test(t.url)
    );
    if (eligible.length === 0) {
      showToast('No eligible tabs (pinned, audible, and localhost skipped).');
      return;
    }

    const addedCount = mergeIntoVault(eligible);
    const closeIds = new Set(eligible.map((t) => t.id));
    setTabs((prev) => {
      let remaining = prev.filter((t) => !closeIds.has(t.id));
      if (remaining.length === 0) {
        remaining = [
          {
            id: nextIdRef.current++,
            title: 'New Tab',
            url: 'about:newtab',
            active: true,
            pinned: false,
            audible: false,
            discarded: false,
            ramMb: 24,
          },
        ];
      } else if (!remaining.some((t) => t.active)) {
        remaining = remaining.map((t, idx) =>
          idx === remaining.length - 1 ? { ...t, active: true, discarded: false } : t
        );
      }
      return remaining;
    });

    const dups = eligible.length - addedCount;
    showToast(
      dups > 0
        ? `Stashed ${addedCount} new (${dups} duplicates) & closed ${eligible.length}.`
        : `Stashed & closed ${eligible.length} tabs (0 MB RAM).`
    );
  };

  const handleStashCurrent = () => {
    const current = tabs.find((t) => t.active);
    if (!current || !/^https?:\/\//i.test(current.url)) {
      showToast('Cannot stash internal browser pages.');
      return;
    }

    const added = mergeIntoVault([current]);
    setTabs((prev) => {
      const remaining = prev.filter((t) => t.id !== current.id);
      if (remaining.length === 0) {
        return [
          {
            id: nextIdRef.current++,
            title: 'New Tab',
            url: 'about:newtab',
            active: true,
            pinned: false,
            audible: false,
            discarded: false,
            ramMb: 24,
          },
        ];
      }
      return remaining.map((t, idx) =>
        idx === remaining.length - 1 ? { ...t, active: true, discarded: false } : t
      );
    });
    showToast(added > 0 ? 'Stashed & closed current tab.' : 'Already vaulted — closed duplicate.');
  };

  const handleFreezeRam = () => {
    const targets = tabs.filter(
      (t) => !t.active && !t.pinned && !t.audible && !t.discarded && /^https?:\/\//i.test(t.url)
    );
    if (targets.length === 0) {
      showToast('All eligible inactive tabs already frozen.');
      return;
    }
    const ids = new Set(targets.map((t) => t.id));
    setTabs((prev) => prev.map((t) => (ids.has(t.id) ? { ...t, discarded: true } : t)));
    showToast(`Froze ${targets.length} inactive tabs to 0 MB RAM.`);
  };

  const handleOpenEntry = (entry: VaultEntry) => {
    const opened: SimTab = {
      id: nextIdRef.current++,
      title: entry.title,
      url: entry.url,
      active: true,
      pinned: false,
      audible: false,
      discarded: false,
      ramMb: 112,
    };
    setTabs((prev) => [...prev.map((t) => ({ ...t, active: false })), opened]);
    if (mode === 'pop') {
      setVault((prev) => prev.filter((v) => v.id !== entry.id));
    }
    setLastEvent(`Opened ${getHostname(entry.url)} in a new active tab (${mode} mode).`);
  };

  const handleCopyMd = async () => {
    if (filteredVault.length === 0) {
      showToast('No tabs to copy.');
      return;
    }
    const md = filteredVault
      .map((item) => {
        const note = item.note ? ` — ${item.note}` : '';
        return `- [ ] [${item.title}](${item.url}) (${item.tag})${note}`;
      })
      .join('\n');
    try {
      await navigator.clipboard.writeText(md);
      showToast(`Copied ${filteredVault.length} tabs as Markdown.`);
    } catch {
      showToast('Clipboard blocked by browser.');
    }
  };

  const handleExportJson = () => {
    if (vault.length === 0) {
      showToast('Vault is empty.');
      return;
    }
    const blob = new Blob(
      [JSON.stringify({ app: 'TabVault', version: 1, exportedAt: new Date().toISOString(), tabs: vault }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tabvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${vault.length} tabs.`);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      const existing = new Set(vault.map((v) => v.url));
      const added: VaultEntry[] = [];
      for (const raw of rawTabs) {
        if (typeof raw?.url !== 'string' || !/^https?:\/\//i.test(raw.url) || existing.has(raw.url)) continue;
        existing.add(raw.url);
        const title = (raw.title || '').trim() || getHostname(raw.url);
        added.push({
          id: `tv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          title,
          url: raw.url,
          tag: VALID_TAGS.includes(raw.tag) ? raw.tag : detectTag(raw.url, title),
          note: typeof raw.note === 'string' ? raw.note.trim() : '',
          savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
        });
      }
      setVault((prev) => [...added, ...prev]);
      showToast(`Imported ${added.length} new tabs.`);
    } catch {
      showToast('Failed to parse JSON.');
    }
  };

  const handleClearVault = () => {
    if (vault.length === 0) {
      showToast('Vault is already empty.');
      return;
    }
    if (!clearArmed) {
      setClearArmed(true);
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = window.setTimeout(() => setClearArmed(false), 3200);
      return;
    }
    setClearArmed(false);
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    setVault([]);
    setEditingId(null);
    showToast('Vault cleared.');
  };

  /* ---------- Browser Simulation Controls ---------- */

  const activeTab = tabs.find((t) => t.active) ?? tabs[0];
  const activeRamMb = tabs.reduce((sum, t) => sum + (t.discarded ? 0 : t.ramMb), 0);
  const frozenCount = tabs.filter((t) => t.discarded).length;
  const protectedCount = tabs.filter((t) => t.pinned || t.audible || isLocalhostUrl(t.url)).length;

  const filteredVault = vault.filter((item) => {
    if (activeFilter !== 'All' && item.tag !== activeFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q) ||
      item.tag.toLowerCase().includes(q) ||
      item.note.toLowerCase().includes(q)
    );
  });

  const activateTab = (id: number) => {
    setTabs((prev) =>
      prev.map((t) => ({
        ...t,
        active: t.id === id,
        discarded: t.id === id ? false : t.discarded,
      }))
    );
  };

  const toggleFlag = (id: number, key: 'pinned' | 'audible') => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, [key]: !t[key] } : t)));
  };

  const closeTab = (id: number) => {
    setTabs((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((t) => t.id !== id);
      if (!filtered.some((t) => t.active)) {
        filtered[filtered.length - 1] = {
          ...filtered[filtered.length - 1],
          active: true,
          discarded: false,
        };
      }
      return filtered;
    });
  };

  const handleAddTab = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = newTabUrl.trim();
    if (!trimmedUrl) return;
    const normalized = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
    const created: SimTab = {
      id: nextIdRef.current++,
      title: newTabTitle.trim() || getHostname(normalized),
      url: normalized,
      active: true,
      pinned: false,
      audible: false,
      discarded: false,
      ramMb: 124,
    };
    setTabs((prev) => [...prev.map((t) => ({ ...t, active: false })), created]);
    setNewTabUrl('');
    setNewTabTitle('');
    setLastEvent(`Opened simulated tab: ${created.title}`);
  };

  const handleResetDemo = () => {
    setTabs(INITIAL_TABS);
    setLastEvent('Restored 8 sample developer tabs.');
  };

  const handleToolbarToggle = () => {
    if (!widgetVisible) {
      setWidgetVisible(true);
      setMinimized(false);
    } else if (minimized) {
      setMinimized(false);
    } else {
      setWidgetVisible(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Metric Strip — hairline vertical dividers */}
      <div className="bg-white border border-black/12 rounded-[8px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/10">
        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-[#71717A]">Open Tabs</div>
          <div className="mt-1 text-2xl font-semibold text-[#09090B] font-mono tabular-nums tracking-tight">
            {tabs.length}
          </div>
        </div>

        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-[#71717A]">Active Memory</div>
          <div className="mt-1 text-2xl font-semibold text-[#09090B] font-mono tabular-nums tracking-tight">
            {activeRamMb} MB
          </div>
        </div>

        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-[#71717A]">Frozen Tabs</div>
          <div className="mt-1 text-2xl font-semibold text-[#09090B] font-mono tabular-nums tracking-tight">
            {frozenCount}
          </div>
        </div>

        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-[#71717A]">Protected (Pin / Audio / Local)</div>
          <div className="mt-1 text-2xl font-semibold text-[#09090B] font-mono tabular-nums tracking-tight">
            {protectedCount}
          </div>
        </div>
      </div>

      {/* Simulated Browser Window with Draggable White Frosted-Glass Floating Widget */}
      <div className="border border-black/14 rounded-[10px] overflow-hidden bg-white shadow-[0_8px_30px_rgba(0,0,0,0.06)] flex flex-col">
        {/* Clean Minimal Browser Bar — Zero Traffic-Light Dots */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#FAFAFA] border-b border-black/10">
          <div className="flex items-center gap-2 px-2.5 h-8 rounded-[5px] bg-white border border-black/14 text-[12px] font-mono min-w-0 flex-1 max-w-2xl">
            <Lock className="w-3.5 h-3.5 text-[#71717A] shrink-0" strokeWidth={1.5} />
            <span className="text-[#71717A] select-none shrink-0">URL</span>
            <span className="text-[#09090B] truncate">{activeTab?.url ?? 'about:newtab'}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium text-[#09090B] bg-white/75 hover:bg-white border border-black/14 hover:border-black/28 rounded-[5px] transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              Reset
            </button>

            <button
              type="button"
              onClick={handleToolbarToggle}
              className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-semibold rounded-[5px] border transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                widgetVisible && !minimized
                  ? 'bg-[#09090B] text-[#FFFFFF] border-[#09090B] hover:bg-[#27272A]'
                  : 'bg-white/75 text-[#09090B] border-black/14 hover:bg-white hover:border-black/28'
              }`}
              title="Toggle TabVault Floating Widget (Alt+V)"
            >
              <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>TabVault</span>
              <span
                className={`font-mono text-[10px] ${
                  widgetVisible && !minimized ? 'text-[#A1A1AA]' : 'text-[#71717A]'
                }`}
              >
                Alt+V
              </span>
            </button>
          </div>
        </div>

        {/* Add Custom Tab Bar */}
        <form
          onSubmit={handleAddTab}
          className="flex flex-wrap sm:flex-nowrap items-center gap-2 px-4 py-2.5 border-b border-black/10 bg-[#FAFAFA]"
        >
          <input
            type="text"
            value={newTabUrl}
            onChange={(e) => setNewTabUrl(e.target.value)}
            placeholder="Open URL (e.g. docs.rs/tokio, localhost:5173, github.com/...)"
            className="flex-1 min-w-[200px] h-8 px-3 rounded-[5px] bg-white border border-black/14 text-xs text-[#09090B] placeholder:text-[#71717A] focus:outline-none focus:border-[#09090B] font-mono"
          />
          <input
            type="text"
            value={newTabTitle}
            onChange={(e) => setNewTabTitle(e.target.value)}
            placeholder="Optional tab title"
            className="w-full sm:w-44 h-8 px-3 rounded-[5px] bg-white border border-black/14 text-xs text-[#09090B] placeholder:text-[#71717A] focus:outline-none focus:border-[#09090B]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-[5px] bg-white/75 hover:bg-white border border-black/14 hover:border-black/28 text-xs font-medium text-[#09090B] transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            Open Tab
          </button>
        </form>

        {/* Simulated Webpage Viewport (Host for Floating Frosted-Glass Widget) */}
        <div
          ref={viewportRef}
          className="relative min-h-[540px] bg-[#F4F4F5] tv-dot-grid overflow-hidden flex flex-col"
        >
          {/* Open Browser Tabs Workspace (Visibly blurred beneath the frosted glass as widget drags!) */}
          <div className="flex-1 overflow-y-auto divide-y divide-black/8 bg-white/60">
            {tabs.map((tab) => {
              const isLocal = isLocalhostUrl(tab.url);
              const tag = detectTag(tab.url, tab.title).toUpperCase();
              return (
                <div
                  key={tab.id}
                  onClick={() => activateTab(tab.id)}
                  className={`flex items-center justify-between gap-3 px-5 py-3 cursor-pointer transition-colors duration-100 ${
                    tab.active ? 'bg-black/[0.045]' : 'hover:bg-black/[0.03]'
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[13px] font-medium truncate ${
                          tab.discarded ? 'text-[#A1A1AA]' : 'text-[#09090B]'
                        }`}
                      >
                        {tab.title}
                      </span>

                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-black/[0.05] border border-black/10 text-[#52525B] shrink-0">
                        [{tag}]
                      </span>

                      {tab.active && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#09090B] text-[#FFFFFF] font-semibold shrink-0">
                          ACTIVE
                        </span>
                      )}

                      {tab.pinned && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-white border border-black/20 text-[#09090B] shrink-0">
                          [PINNED]
                        </span>
                      )}

                      {tab.audible && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-white border border-black/20 text-[#09090B] shrink-0">
                          [AUDIO]
                        </span>
                      )}

                      {tab.discarded && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-white border border-black/14 text-[#71717A] shrink-0">
                          <Snowflake className="w-2.5 h-2.5" strokeWidth={1.5} />
                          [FROZEN]
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#71717A] min-w-0">
                      <span className="font-mono truncate">{tab.url}</span>
                      {(tab.pinned || tab.audible || isLocal) && (
                        <span className="text-[#52525B] font-mono shrink-0">
                          · skipped by Stash All
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      className={`text-xs font-mono tabular-nums w-16 text-right ${
                        tab.discarded ? 'text-[#A1A1AA]' : 'text-[#52525B]'
                      }`}
                    >
                      {tab.discarded ? '0 MB' : `${tab.ramMb} MB`}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleFlag(tab.id, 'pinned')}
                      title={tab.pinned ? 'Unpin tab' : 'Pin tab'}
                      aria-label={tab.pinned ? 'Unpin tab' : 'Pin tab'}
                      className={`p-1.5 rounded-[4px] border transition-colors duration-100 cursor-pointer ${
                        tab.pinned
                          ? 'bg-[#09090B] border-[#09090B] text-[#FFFFFF]'
                          : 'bg-transparent border-transparent text-[#71717A] hover:text-[#09090B] hover:bg-black/5'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFlag(tab.id, 'audible')}
                      title={tab.audible ? 'Mute audio state' : 'Mark tab audible'}
                      aria-label={tab.audible ? 'Mute audio state' : 'Mark tab audible'}
                      className={`p-1.5 rounded-[4px] border transition-colors duration-100 cursor-pointer ${
                        tab.audible
                          ? 'bg-[#09090B] border-[#09090B] text-[#FFFFFF]'
                          : 'bg-transparent border-transparent text-[#71717A] hover:text-[#09090B] hover:bg-black/5'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>

                    <button
                      type="button"
                      onClick={() => closeTab(tab.id)}
                      disabled={tabs.length <= 1}
                      title="Close tab"
                      aria-label="Close tab"
                      className="p-1.5 rounded-[4px] border border-transparent text-[#71717A] hover:text-[#09090B] hover:bg-black/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating White Frosted-Glass Widget (Expanded) */}
          {widgetVisible && !minimized && pos && (
            <section
              ref={(el) => {
                widgetRef.current = el;
              }}
              aria-label="TabVault Floating Widget"
              style={{
                left: pos.x,
                top: pos.y,
                width: 'min(300px, calc(100% - 24px))',
                maxHeight: 'min(460px, calc(100% - 24px))',
              }}
              className={`absolute z-20 tv-glass-panel rounded-[10px] flex flex-col overflow-hidden select-none ${
                dragging ? 'cursor-grabbing' : ''
              }`}
            >
              {/* Draggable Header Bar */}
              <header
                onPointerDown={(e) => handleDragStart(e, false)}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                onPointerCancel={handleDragEnd}
                className="flex items-center justify-between gap-1.5 px-2.5 py-2 border-b border-black/10 cursor-grab touch-none shrink-0"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="17"
                    height="17"
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <rect x="3" y="3" width="58" height="58" rx="10" fill="#09090B" />
                    <rect x="14" y="16" width="36" height="7" rx="2" fill="#FFFFFF" />
                    <rect x="14" y="28.5" width="26" height="7" rx="2" fill="#A1A1AA" />
                    <rect x="14" y="41" width="18" height="7" rx="2" fill="#52525B" />
                  </svg>
                  <span className="text-[13px] font-semibold tracking-[-0.02em] text-[#09090B]">
                    TabVault
                  </span>
                  <span className="inline-flex items-center justify-center min-w-[20px] h-[18px] px-1 rounded-[4px] bg-black/[0.06] border border-black/10 text-[10px] font-mono font-semibold tabular-nums text-[#09090B]">
                    {vault.length}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <div className="inline-flex items-center bg-black/[0.05] border border-black/10 rounded-[5px] p-[1.5px]">
                    <button
                      type="button"
                      onClick={() => setMode('pop')}
                      className={`px-1.5 py-0.5 rounded-[3.5px] text-[10px] transition-colors cursor-pointer ${
                        mode === 'pop'
                          ? 'bg-[#09090B] text-[#FFFFFF] font-semibold'
                          : 'text-[#52525B] hover:text-[#09090B]'
                      }`}
                    >
                      Pop
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('keep')}
                      className={`px-1.5 py-0.5 rounded-[3.5px] text-[10px] transition-colors cursor-pointer ${
                        mode === 'keep'
                          ? 'bg-[#09090B] text-[#FFFFFF] font-semibold'
                          : 'text-[#52525B] hover:text-[#09090B]'
                      }`}
                    >
                      Keep
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMinimized(true)}
                    title="Minimize to corner pill"
                    aria-label="Minimize TabVault"
                    className="w-[22px] h-[22px] rounded-[4px] text-[#52525B] hover:text-[#09090B] hover:bg-black/[0.07] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3 h-3" strokeWidth={1.6} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setWidgetVisible(false)}
                    title="Hide widget (Alt+V to reopen)"
                    aria-label="Hide TabVault"
                    className="w-[22px] h-[22px] rounded-[4px] text-[#52525B] hover:text-[#09090B] hover:bg-black/[0.07] inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" strokeWidth={1.6} />
                  </button>
                </div>
              </header>

              {/* Action Row */}
              <div className="grid grid-cols-[1.05fr_0.85fr_1.1fr] gap-1.5 px-2.5 pt-2 pb-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleStashAll}
                  className="h-7 px-2 rounded-[5px] bg-[#09090B] hover:bg-[#27272A] text-[#FFFFFF] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  + Stash All
                </button>
                <button
                  type="button"
                  onClick={handleStashCurrent}
                  className="h-7 px-2 rounded-[5px] bg-white/75 hover:bg-white border border-black/14 hover:border-black/28 text-[#09090B] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  + Current
                </button>
                <button
                  type="button"
                  onClick={handleFreezeRam}
                  className="h-7 px-1.5 rounded-[5px] bg-white/75 hover:bg-white border border-black/14 hover:border-black/28 text-[#09090B] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Snowflake className="w-3 h-3 shrink-0" strokeWidth={1.6} />
                  Freeze RAM
                </button>
              </div>

              {/* Search & Filter Row */}
              <div className="px-2.5 pb-2 border-b border-black/10 shrink-0 space-y-1.5">
                <div className="relative flex items-center">
                  <Search
                    className="w-3 h-3 text-[#71717A] absolute left-2 pointer-events-none"
                    strokeWidth={1.6}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter title, domain, or note..."
                    className="w-full h-[27px] pl-6 pr-6 rounded-[5px] bg-white/75 border border-black/14 text-[11px] text-[#09090B] placeholder:text-[#71717A] focus:outline-none focus:border-[#09090B] focus:bg-white select-text"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-1 w-4 h-4 rounded-[3px] text-[#52525B] hover:text-[#09090B] hover:bg-black/10 inline-flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" strokeWidth={1.6} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 overflow-x-auto">
                  {(['All', ...VALID_TAGS] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      className={`px-1.5 py-0.5 rounded-[4px] font-mono text-[10px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeFilter === filter
                          ? 'bg-[#09090B] border-[#09090B] text-[#FFFFFF] font-semibold'
                          : 'bg-white/65 border-black/12 text-[#52525B] hover:bg-white hover:text-[#09090B]'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toast */}
              {toast && (
                <div className="mx-2.5 mt-1.5 px-2 py-1 rounded-[5px] bg-[#09090B] text-[#FFFFFF] font-mono text-[10px] shrink-0">
                  {toast}
                </div>
              )}

              {/* Scrollable Saved Vault List */}
              <div className="flex-1 overflow-y-auto min-h-[110px]">
                {filteredVault.length === 0 ? (
                  <div className="m-2.5 p-4 text-center rounded-[6px] border border-black/10 bg-white/50">
                    <div className="text-[11.5px] font-semibold text-[#09090B]">
                      {vault.length === 0 ? 'Vault empty' : 'No matching tabs'}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-[#71717A]">
                      {vault.length === 0
                        ? 'Click "+ Stash All" or "+ Current" to park tabs at 0 MB RAM.'
                        : 'Clear search or switch category filters.'}
                    </div>
                  </div>
                ) : (
                  filteredVault.map((entry) => {
                    const isEditing = editingId === entry.id;
                    const domain = getHostname(entry.url).replace(/^www\./, '');
                    return (
                      <div
                        key={entry.id}
                        onClick={() => {
                          if (!isEditing) handleOpenEntry(entry);
                        }}
                        className="group border-b border-black/8 px-2.5 py-1.5 hover:bg-black/[0.045] cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-1.5 min-h-[22px]">
                          <span className="w-4 h-4 rounded-[3px] bg-black/[0.05] border border-black/10 text-[9px] font-mono font-semibold text-[#52525B] inline-flex items-center justify-center shrink-0">
                            {(domain[0] || entry.title[0] || 'T').toUpperCase()}
                          </span>

                          <span
                            className="text-[11.5px] font-medium text-[#09090B] truncate flex-1 min-w-0"
                            title={`${entry.title} — ${entry.url}`}
                          >
                            {entry.title}
                          </span>

                          <span className="font-mono text-[9px] px-1 py-0.5 rounded-[3px] bg-black/[0.06] border border-black/10 text-[#52525B] shrink-0">
                            [{entry.tag.toUpperCase()}]
                          </span>

                          <div
                            className={`flex items-center gap-1 shrink-0 transition-opacity ${
                              isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditing) {
                                  setEditingId(null);
                                } else {
                                  setEditingId(entry.id);
                                  setNoteDraft(entry.note);
                                }
                              }}
                              className="h-5 px-1.5 rounded-[3px] border border-black/14 bg-white/90 hover:bg-[#09090B] hover:text-white font-mono text-[9.5px] text-[#09090B] cursor-pointer"
                            >
                              Note
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setVault((prev) => prev.filter((v) => v.id !== entry.id));
                                if (editingId === entry.id) setEditingId(null);
                              }}
                              className="h-5 px-1.5 rounded-[3px] border border-black/14 bg-white/90 hover:bg-[#09090B] hover:text-white font-mono text-[9.5px] text-[#09090B] cursor-pointer"
                            >
                              Del
                            </button>
                          </div>
                        </div>

                        {isEditing ? (
                          <form
                            onClick={(e) => e.stopPropagation()}
                            onSubmit={(e) => {
                              e.preventDefault();
                              setVault((prev) =>
                                prev.map((v) =>
                                  v.id === entry.id ? { ...v, note: noteDraft.trim() } : v
                                )
                              );
                              setEditingId(null);
                            }}
                            className="mt-1 ml-5 flex items-center gap-1"
                          >
                            <input
                              type="text"
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              placeholder="1-line dev note..."
                              autoFocus
                              className="flex-1 min-w-0 h-6 px-1.5 rounded-[4px] border border-[#09090B] bg-white text-[10px] font-mono text-[#09090B] outline-none select-text"
                            />
                            <button
                              type="submit"
                              className="h-6 px-2 rounded-[4px] bg-[#09090B] text-white text-[10px] font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </form>
                        ) : (
                          entry.note && (
                            <div className="mt-1 ml-5 px-1.5 py-0.5 rounded-[3px] bg-black/[0.045] border border-black/8 font-mono text-[10px] text-[#52525B] truncate">
                              {entry.note}
                            </div>
                          )
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <footer className="border-t border-black/10 bg-white/55 px-2.5 py-2 shrink-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-[10px] font-medium tabular-nums text-[#52525B]">
                    {vault.length} {vault.length === 1 ? 'tab' : 'tabs'} parked at 0 MB RAM
                  </span>
                  <span className="font-mono text-[9.5px] text-[#71717A]">Alt+V</span>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={handleCopyMd}
                    className="h-6 rounded-[4px] border border-black/14 bg-white/75 hover:bg-white text-[10px] font-medium text-[#09090B] cursor-pointer"
                  >
                    Copy MD
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="h-6 rounded-[4px] border border-black/14 bg-white/75 hover:bg-white text-[10px] font-medium text-[#09090B] cursor-pointer"
                  >
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-6 rounded-[4px] border border-black/14 bg-white/75 hover:bg-white text-[10px] font-medium text-[#09090B] cursor-pointer"
                  >
                    Import
                  </button>
                  <button
                    type="button"
                    onClick={handleClearVault}
                    className={`h-6 rounded-[4px] border text-[10px] cursor-pointer ${
                      clearArmed
                        ? 'bg-[#09090B] border-[#09090B] text-white font-semibold'
                        : 'border-black/14 bg-white/75 hover:bg-white text-[#09090B] font-medium'
                    }`}
                  >
                    {clearArmed ? 'Confirm?' : 'Clear'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJson}
                    hidden
                  />
                </div>
              </footer>
            </section>
          )}

          {/* Minimized Floating Corner Pill */}
          {widgetVisible && minimized && pos && (
            <button
              ref={(el) => {
                widgetRef.current = el;
              }}
              type="button"
              onPointerDown={(e) => handleDragStart(e, true)}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              style={{ left: pos.x, top: pos.y }}
              title="Click to expand TabVault or drag anywhere"
              className={`absolute z-20 tv-glass-pill rounded-full px-3 py-1.5 inline-flex items-center gap-2 text-xs font-semibold tracking-[-0.01em] text-[#09090B] touch-none select-none ${
                dragging ? 'cursor-grabbing' : 'cursor-grab hover:bg-white/95'
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="58" height="58" rx="10" fill="#09090B" />
                <rect x="14" y="16" width="36" height="7" rx="2" fill="#FFFFFF" />
                <rect x="14" y="28.5" width="26" height="7" rx="2" fill="#A1A1AA" />
                <rect x="14" y="41" width="18" height="7" rx="2" fill="#52525B" />
              </svg>
              <span>TabVault</span>
              <span className="text-[#71717A]" aria-hidden="true">
                •
              </span>
              <span className="font-mono text-[11px] tabular-nums">{vault.length}</span>
            </button>
          )}

          {/* Bottom Simulator Hint Line */}
          <div className="px-4 py-2 border-t border-black/10 bg-[#FAFAFA] text-[11px] font-mono text-[#52525B] flex items-center justify-between gap-4 shrink-0">
            <span className="truncate">{lastEvent}</span>
            <span className="text-[#71717A] whitespace-nowrap shrink-0">
              Shadow DOM · {pos ? `${pos.x}px, ${pos.y}px` : 'docked'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
