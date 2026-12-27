import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pin,
  Volume2,
  Snowflake,
  Plus,
  RotateCcw,
  X,
  PanelRight,
  Lock,
} from 'lucide-react';
import { RAW_EXTENSION_ASSETS } from '../data/projectFiles';

export interface SimTab {
  id: number;
  title: string;
  url: string;
  favIconUrl: string;
  active: boolean;
  pinned: boolean;
  audible: boolean;
  discarded: boolean;
  ramMb: number;
}

const INITIAL_TABS: SimTab[] = [
  {
    id: 1,
    title: 'Mail — Engineering Alerts',
    url: 'https://mail.google.com/mail/u/0/#inbox',
    favIconUrl: '',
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
    favIconUrl: '',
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
    favIconUrl: '',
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
    favIconUrl: '',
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
    favIconUrl: '',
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
    favIconUrl: '',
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
    favIconUrl: '',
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
    favIconUrl: '',
    active: false,
    pinned: false,
    audible: false,
    discarded: false,
    ramMb: 152,
  },
];

const SIM_STORAGE_KEY = 'tabvault_simulator_storage_v1';

function buildSidebarSrcDoc(): string {
  const fontLinks = `
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
`;

  const bridgeScript = `
<script>
(function() {
  const pending = new Map();
  let reqCounter = 1;

  function rpc(method, args) {
    return new Promise((resolve, reject) => {
      const id = reqCounter++;
      pending.set(id, { resolve, reject });
      window.parent.postMessage({ source: 'tabvault-ext', id, method, args }, '*');
    });
  }

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || msg.source !== 'tabvault-host') return;
    if (msg.type === 'response' && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error));
      else resolve(msg.result);
    }
  });

  const api = {
    runtime: { lastError: null },
    storage: {
      local: {
        get: (keys) => rpc('storage.get', [keys]),
        set: (items) => rpc('storage.set', [items]),
      },
      onChanged: {
        addListener: () => {},
      },
    },
    tabs: {
      query: (queryInfo) => rpc('tabs.query', [queryInfo]),
      create: (createProps) => rpc('tabs.create', [createProps]),
      remove: (tabIds) => rpc('tabs.remove', [tabIds]),
      discard: (tabId) => rpc('tabs.discard', [tabId]),
    },
  };

  window.browser = api;
  window.chrome = api;
})();
</script>
`;

  const safeCss = RAW_EXTENSION_ASSETS.sidebarCss.replace(/<\/style>/gi, '<\\/style>');
  const safeJs = RAW_EXTENSION_ASSETS.sidebarJs.replace(/<\/script>/gi, '<\\/script>');

  return RAW_EXTENSION_ASSETS.sidebarHtml
    .replace(
      '<link rel="stylesheet" href="sidebar.css" />',
      `${fontLinks}<style>${safeCss}</style>${bridgeScript}`
    )
    .replace(
      '<script src="sidebar.js"></script>',
      `<script>${safeJs}</script>`
    );
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function getTabCategoryTag(url: string): string {
  const host = getHostname(url).toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.local') ||
    host.endsWith('.test')
  ) {
    return '[LOCAL]';
  }
  if (
    host.includes('github.com') ||
    host.includes('gitlab.com') ||
    host.includes('stackoverflow.com') ||
    host.includes('npmjs.com')
  ) {
    return '[CODE]';
  }
  if (
    host.includes('developer.mozilla.org') ||
    host.includes('typescriptlang.org') ||
    host.startsWith('docs.') ||
    url.includes('/docs')
  ) {
    return '[DOCS]';
  }
  if (
    host.includes('aws.amazon.com') ||
    host.includes('vercel.com') ||
    host.includes('cloudflare.com') ||
    host.includes('cloud.google.com')
  ) {
    return '[CLOUD]';
  }
  return '[OTHER]';
}

export function ExtensionSimulator() {
  const [tabs, setTabs] = useState<SimTab[]>(() => INITIAL_TABS);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [newTabUrl, setNewTabUrl] = useState('');
  const [newTabTitle, setNewTabTitle] = useState('');
  const [lastEvent, setLastEvent] = useState(
    'Click "+ Stash All" or "Freeze RAM" inside the docked TabVault sidebar.'
  );

  const tabsRef = useRef<SimTab[]>(tabs);
  const nextIdRef = useRef<number>(100);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setSidebarOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const readLocalStore = (): Record<string, unknown> => {
      try {
        const raw = localStorage.getItem(SIM_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };

    const writeLocalStore = (patch: Record<string, unknown>) => {
      const next = { ...readLocalStore(), ...patch };
      localStorage.setItem(SIM_STORAGE_KEY, JSON.stringify(next));
    };

    const onMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || msg.source !== 'tabvault-ext') return;

      const reply = (result?: unknown, error?: string) => {
        iframeRef.current?.contentWindow?.postMessage(
          { source: 'tabvault-host', type: 'response', id: msg.id, result, error },
          '*'
        );
      };

      try {
        switch (msg.method) {
          case 'storage.get': {
            const keys = msg.args?.[0];
            const store = readLocalStore();
            if (Array.isArray(keys)) {
              const out: Record<string, unknown> = {};
              for (const k of keys) {
                if (k in store) out[k] = store[k];
              }
              reply(out);
            } else if (typeof keys === 'string') {
              reply({ [keys]: store[keys] });
            } else {
              reply(store);
            }
            return;
          }

          case 'storage.set': {
            const patch = msg.args?.[0] || {};
            writeLocalStore(patch);
            reply(undefined);
            return;
          }

          case 'tabs.query': {
            const q = msg.args?.[0] || {};
            const matched = tabsRef.current.filter((t) => {
              if (typeof q.active === 'boolean' && t.active !== q.active) return false;
              return true;
            });
            reply(matched);
            return;
          }

          case 'tabs.create': {
            const props = msg.args?.[0] || {};
            const id = nextIdRef.current++;
            const url = props.url || 'about:newtab';
            const makeActive = props.active !== false;
            const created: SimTab = {
              id,
              title: props.url ? getHostname(url) : 'New Tab',
              url,
              favIconUrl: '',
              active: makeActive,
              pinned: false,
              audible: false,
              discarded: false,
              ramMb: props.url ? 112 : 24,
            };

            const updated = [
              ...tabsRef.current.map((t) => (makeActive ? { ...t, active: false } : t)),
              created,
            ];
            tabsRef.current = updated;
            setTabs(updated);
            setLastEvent(
              props.url
                ? `Opened restored tab: ${getHostname(url)}`
                : 'Created blank tab so browser window stays open.'
            );
            reply(created);
            return;
          }

          case 'tabs.remove': {
            const rawIds = msg.args?.[0];
            const idSet = new Set<number>(Array.isArray(rawIds) ? rawIds : [rawIds]);
            let remaining = tabsRef.current.filter((t) => !idSet.has(t.id));
            if (remaining.length > 0 && !remaining.some((t) => t.active)) {
              remaining = remaining.map((t, idx) =>
                idx === remaining.length - 1 ? { ...t, active: true, discarded: false } : t
              );
            }
            tabsRef.current = remaining;
            setTabs(remaining);
            setLastEvent(
              `Closed ${idSet.size} stashed ${idSet.size === 1 ? 'tab' : 'tabs'} — memory reclaimed to 0 MB.`
            );
            reply(undefined);
            return;
          }

          case 'tabs.discard': {
            const targetId = msg.args?.[0];
            const updated = tabsRef.current.map((t) =>
              t.id === targetId ? { ...t, discarded: true } : t
            );
            tabsRef.current = updated;
            setTabs(updated);
            setLastEvent('Discarded inactive tabs to 0 MB RAM without closing them.');
            reply(updated.find((t) => t.id === targetId));
            return;
          }

          default:
            reply(undefined, `Unsupported method: ${msg.method}`);
        }
      } catch (err) {
        reply(undefined, err instanceof Error ? err.message : 'Simulator bridge error');
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const srcDoc = useMemo(() => buildSidebarSrcDoc(), []);

  const activeTab = tabs.find((t) => t.active) ?? tabs[0];
  const activeRamMb = tabs.reduce((sum, t) => sum + (t.discarded ? 0 : t.ramMb), 0);
  const frozenCount = tabs.filter((t) => t.discarded).length;
  const protectedCount = tabs.filter(
    (t) =>
      t.pinned ||
      t.audible ||
      /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(t.url)
  ).length;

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
    setTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [key]: !t[key] } : t))
    );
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
    const normalized = /^https?:\/\//i.test(trimmedUrl)
      ? trimmedUrl
      : `https://${trimmedUrl}`;

    const id = nextIdRef.current++;
    const title = newTabTitle.trim() || getHostname(normalized);
    const created: SimTab = {
      id,
      title,
      url: normalized,
      favIconUrl: '',
      active: true,
      pinned: false,
      audible: false,
      discarded: false,
      ramMb: 124,
    };

    setTabs((prev) => [...prev.map((t) => ({ ...t, active: false })), created]);
    setNewTabUrl('');
    setNewTabTitle('');
    setLastEvent(`Opened simulated tab: ${title}`);
  };

  const handleResetDemo = () => {
    setTabs(INITIAL_TABS);
    setLastEvent('Restored 8 sample developer tabs.');
  };

  return (
    <div className="space-y-6">
      {/* Top Metric Strip — stark monochrome with 1px solid #262626 vertical dividers */}
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#262626]">
        <div className="px-5 py-4">
          <div className="text-[11px] font-medium text-[#A3A3A3]">Open Tabs</div>
          <div className="mt-1.5 text-2xl font-semibold text-[#FFFFFF] font-mono tabular-nums tracking-tight">
            {tabs.length}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[11px] font-medium text-[#A3A3A3]">Active Memory</div>
          <div className="mt-1.5 text-2xl font-semibold text-[#FFFFFF] font-mono tabular-nums tracking-tight">
            {activeRamMb} MB
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[11px] font-medium text-[#A3A3A3]">Frozen Tabs</div>
          <div className="mt-1.5 text-2xl font-semibold text-[#FFFFFF] font-mono tabular-nums tracking-tight">
            {frozenCount}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[11px] font-medium text-[#A3A3A3]">Protected (Pin / Audio / Local)</div>
          <div className="mt-1.5 text-2xl font-semibold text-[#FFFFFF] font-mono tabular-nums tracking-tight">
            {protectedCount}
          </div>
        </div>
      </div>

      {/* Simulated Browser Shell + Docked Monochrome TabVault Side Panel */}
      <div className="border border-[#262626] rounded-[6px] overflow-hidden bg-[#000000] flex flex-col">
        {/* Simulated Browser Address Bar — ZERO traffic light dots */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#0A0A0A] border-b border-[#262626]">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-2xl">
            <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-[4px] bg-[#000000] border border-[#262626] text-[12px] text-[#A3A3A3] font-mono min-w-0 flex-1">
              <Lock className="w-3.5 h-3.5 text-[#525252] shrink-0" strokeWidth={1.5} />
              <span className="text-[#525252] select-none shrink-0">URL</span>
              <span className="text-[#FFFFFF] truncate">{activeTab?.url ?? 'about:newtab'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium text-[#FFFFFF] bg-[#0A0A0A] hover:bg-[#171717] border border-[#262626] hover:border-[#404040] rounded-[4px] transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              Reset
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-[4px] border transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                sidebarOpen
                  ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] hover:bg-[#E5E5E5] font-semibold'
                  : 'bg-[#0A0A0A] text-[#FFFFFF] border-[#262626] hover:bg-[#171717] hover:border-[#404040]'
              }`}
              title="Toggle TabVault Sidebar (Alt+V)"
            >
              <PanelRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>TabVault</span>
              <span className={`font-mono text-[10px] ${sidebarOpen ? 'text-[#525252]' : 'text-[#A3A3A3]'}`}>
                Alt+V
              </span>
            </button>
          </div>
        </div>

        {/* Main Split: Simulated Open Tabs + Live Extension Iframe */}
        <div className="flex flex-col lg:flex-row min-h-[620px]">
          {/* Left Pane: Simulated Open Browser Tabs */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#000000]">
            {/* Add Custom Tab Form */}
            <form
              onSubmit={handleAddTab}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-3 border-b border-[#262626] bg-[#0A0A0A]"
            >
              <input
                type="text"
                value={newTabUrl}
                onChange={(e) => setNewTabUrl(e.target.value)}
                placeholder="Open URL (e.g. docs.rs/tokio, localhost:5173, github.com/...)"
                className="flex-1 min-w-[200px] h-8 px-3 rounded-[4px] bg-[#000000] border border-[#262626] text-xs text-[#FFFFFF] placeholder:text-[#525252] focus:outline-none focus:border-[#FFFFFF] font-mono transition-colors duration-100"
              />
              <input
                type="text"
                value={newTabTitle}
                onChange={(e) => setNewTabTitle(e.target.value)}
                placeholder="Optional title"
                className="w-full sm:w-40 h-8 px-3 rounded-[4px] bg-[#000000] border border-[#262626] text-xs text-[#FFFFFF] placeholder:text-[#525252] focus:outline-none focus:border-[#FFFFFF] transition-colors duration-100"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-[4px] bg-[#0A0A0A] hover:bg-[#171717] border border-[#262626] hover:border-[#404040] text-xs font-medium text-[#FFFFFF] transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                Open Tab
              </button>
            </form>

            {/* Open Tab Rows */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#262626]">
              {tabs.map((tab) => {
                const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(tab.url);
                const categoryTag = getTabCategoryTag(tab.url);

                return (
                  <div
                    key={tab.id}
                    onClick={() => activateTab(tab.id)}
                    className={`group flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer transition-colors duration-100 ${
                      tab.active ? 'bg-[#141414]' : 'bg-[#000000] hover:bg-[#141414]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-[13px] font-medium truncate ${
                            tab.discarded ? 'text-[#525252]' : 'text-[#FFFFFF]'
                          }`}
                        >
                          {tab.title}
                        </span>

                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#171717] border border-[#262626] text-[#A3A3A3] shrink-0">
                          {categoryTag}
                        </span>

                        {tab.active && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#FFFFFF] text-[#000000] font-semibold shrink-0">
                            ACTIVE
                          </span>
                        )}

                        {tab.pinned && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#171717] border border-[#404040] text-[#FFFFFF] shrink-0">
                            [PINNED]
                          </span>
                        )}

                        {tab.audible && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#171717] border border-[#404040] text-[#FFFFFF] shrink-0">
                            [AUDIO]
                          </span>
                        )}

                        {tab.discarded && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#0A0A0A] border border-[#262626] text-[#A3A3A3] shrink-0">
                            <Snowflake className="w-2.5 h-2.5" strokeWidth={1.5} />
                            [FROZEN]
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#525252] min-w-0">
                        <span className="font-mono truncate">{tab.url}</span>
                        {(tab.pinned || tab.audible || isLocal) && (
                          <span className="text-[#A3A3A3] font-mono shrink-0">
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
                          tab.discarded ? 'text-[#525252]' : 'text-[#A3A3A3]'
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
                            ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#000000]'
                            : 'bg-transparent border-transparent text-[#525252] hover:text-[#FFFFFF] hover:bg-[#171717] hover:border-[#262626]'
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
                            ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#000000]'
                            : 'bg-transparent border-transparent text-[#525252] hover:text-[#FFFFFF] hover:bg-[#171717] hover:border-[#262626]'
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
                        className="p-1.5 rounded-[4px] border border-transparent text-[#525252] hover:text-[#FFFFFF] hover:bg-[#171717] hover:border-[#262626] disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Simulator Status Line */}
            <div className="px-4 py-2.5 border-t border-[#262626] bg-[#0A0A0A] text-[11px] font-mono text-[#A3A3A3] flex items-center justify-between gap-4">
              <span className="truncate">{lastEvent}</span>
              <span className="text-[#525252] whitespace-nowrap shrink-0">
                tabvault/src/sidebar.js
              </span>
            </div>
          </div>

          {/* Right Pane: Docked Real Monochrome TabVault Extension Sidebar */}
          {sidebarOpen && (
            <aside
              aria-label="TabVault Live Extension Panel"
              className="w-full lg:w-[372px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#262626] bg-[#000000] h-[560px] lg:h-[620px]"
            >
              <iframe
                ref={iframeRef}
                title="TabVault Live Extension Sidebar"
                srcDoc={srcDoc}
                className="w-full h-full border-0 block bg-[#000000]"
                sandbox="allow-scripts allow-downloads allow-same-origin"
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
