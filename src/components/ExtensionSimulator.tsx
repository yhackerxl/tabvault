import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pin,
  Volume2,
  Snowflake,
  Plus,
  RotateCcw,
  X,
  PanelRight,
  Globe,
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
    title: 'Pull Request #418: Migrate worker queue to zero-copy buffers · acme/core',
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

  // Safely embed CSS and JS without accidentally breaking closing tags
  const safeCss = RAW_EXTENSION_ASSETS.sidebarCss.replace(/<\/style>/gi, '<\\/style>');
  const safeJs = RAW_EXTENSION_ASSETS.sidebarJs.replace(/<\/script>/gi, '<\\/script>');

  return RAW_EXTENSION_ASSETS.sidebarHtml
    .replace(
      '<link rel="stylesheet" href="sidebar.css" />',
      `<style>${safeCss}</style>${bridgeScript}`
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

export function ExtensionSimulator() {
  const [tabs, setTabs] = useState<SimTab[]>(() => INITIAL_TABS);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [newTabUrl, setNewTabUrl] = useState('');
  const [newTabTitle, setNewTabTitle] = useState('');
  const [lastEvent, setLastEvent] = useState(
    'Try clicking "+ Stash All" or "❄ Freeze RAM" inside the live TabVault sidebar.'
  );

  const tabsRef = useRef<SimTab[]>(tabs);
  const nextIdRef = useRef<number>(100);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  // Support Alt+V keyboard shortcut just like manifest commands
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

  // Bridge WebExtensions API calls from the live sidebar.js iframe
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
    setLastEvent(`Opened new simulated tab: ${title}`);
  };

  const handleResetDemo = () => {
    setTabs(INITIAL_TABS);
    setLastEvent('Restored 8 sample developer tabs.');
  };

  return (
    <div className="space-y-6">
      {/* Compact Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-400">Open Browser Tabs</div>
          <div className="mt-1 text-2xl font-semibold text-slate-100 font-mono tabular-nums">
            {tabs.length}
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-400">Active Tab Memory</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-400 font-mono tabular-nums">
            {activeRamMb} MB
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-400">Frozen at 0 MB</div>
          <div className="mt-1 text-2xl font-semibold text-sky-400 font-mono tabular-nums">
            {frozenCount}
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-400">Protected (Pin / Audio / Local)</div>
          <div className="mt-1 text-2xl font-semibold text-amber-400 font-mono tabular-nums">
            {protectedCount}
          </div>
        </div>
      </div>

      {/* Simulated Browser Shell + Real Live Extension Side Panel */}
      <div className="border border-slate-800 rounded-xl overflow-hidden bg-[#0f172a] flex flex-col">
        {/* Browser Chrome Header */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#0b1222] border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
            </div>
            <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-[#0f172a] border border-slate-800 text-xs text-slate-300 font-mono truncate max-w-xl">
              <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{activeTab?.url ?? 'about:newtab'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Tabs
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sidebarOpen
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
              title="Toggle TabVault Sidebar (Alt+V)"
            >
              <PanelRight className="w-3.5 h-3.5" />
              TabVault (Alt+V)
            </button>
          </div>
        </div>

        {/* Main Split: Simulated Open Tabs + Live Extension Iframe */}
        <div className="flex flex-col lg:flex-row min-h-[620px]">
          {/* Left Pane: Simulated Open Browser Tabs */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#0b1120]">
            {/* Add Custom Tab Form */}
            <form
              onSubmit={handleAddTab}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-4 border-b border-slate-800/80 bg-[#0f172a]/50"
            >
              <input
                type="text"
                value={newTabUrl}
                onChange={(e) => setNewTabUrl(e.target.value)}
                placeholder="Open a URL (e.g. docs.rs/tokio, localhost:5173, github.com/...) "
                className="flex-1 min-w-[200px] h-9 px-3 rounded-md bg-[#0b1222] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
              />
              <input
                type="text"
                value={newTabTitle}
                onChange={(e) => setNewTabTitle(e.target.value)}
                placeholder="Optional tab title"
                className="w-full sm:w-44 h-9 px-3 rounded-md bg-[#0b1222] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Open Tab
              </button>
            </form>

            {/* Open Tab Rows */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
              {tabs.map((tab) => {
                const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(tab.url);
                const skipReason = tab.pinned
                  ? 'Pinned (skipped by Stash All)'
                  : tab.audible
                    ? 'Audible (skipped by Stash All)'
                    : isLocal
                      ? 'Localhost server (skipped by Stash All)'
                      : null;

                return (
                  <div
                    key={tab.id}
                    onClick={() => activateTab(tab.id)}
                    className={`group flex items-center justify-between gap-4 px-4 py-3 cursor-pointer transition-colors ${
                      tab.active ? 'bg-slate-800/70' : 'hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-sm font-medium truncate ${
                            tab.discarded ? 'text-slate-500' : 'text-slate-100'
                          }`}
                        >
                          {tab.title}
                        </span>
                        {tab.active && (
                          <span className="text-[11px] font-medium text-emerald-400 shrink-0">
                            · Active
                          </span>
                        )}
                        {tab.discarded && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 shrink-0">
                            <Snowflake className="w-3 h-3" /> Frozen
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400 min-w-0">
                        <span className="font-mono truncate">{tab.url}</span>
                        {skipReason && (
                          <span className="text-amber-400/90 shrink-0">· {skipReason}</span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className={`text-xs font-mono tabular-nums w-16 text-right ${
                          tab.discarded ? 'text-sky-400' : 'text-slate-400'
                        }`}
                      >
                        {tab.discarded ? '0 MB' : `${tab.ramMb} MB`}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleFlag(tab.id, 'pinned')}
                        title={tab.pinned ? 'Unpin tab' : 'Pin tab'}
                        aria-label={tab.pinned ? 'Unpin tab' : 'Pin tab'}
                        className={`p-1.5 rounded border transition-colors cursor-pointer ${
                          tab.pinned
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'border-transparent text-slate-500 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFlag(tab.id, 'audible')}
                        title={tab.audible ? 'Mute audio state' : 'Mark tab audible'}
                        aria-label={tab.audible ? 'Mute audio state' : 'Mark tab audible'}
                        className={`p-1.5 rounded border transition-colors cursor-pointer ${
                          tab.audible
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'border-transparent text-slate-500 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => closeTab(tab.id)}
                        disabled={tabs.length <= 1}
                        title="Close tab"
                        aria-label="Close tab"
                        className="p-1.5 rounded border border-transparent text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Simulator Footnote */}
            <div className="px-4 py-2.5 border-t border-slate-800 bg-[#0b1222] text-xs text-slate-400 flex items-center justify-between gap-4">
              <span className="truncate">{lastEvent}</span>
              <span className="text-slate-500 whitespace-nowrap shrink-0">
                Running live <code className="text-slate-300">tabvault/src/sidebar.js</code>
              </span>
            </div>
          </div>

          {/* Right Pane: Docked Real TabVault Extension Sidebar */}
          {sidebarOpen && (
            <aside
              aria-label="TabVault Live Extension Panel"
              className="w-full lg:w-[368px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#0f172a] h-[560px] lg:h-[620px]"
            >
              <iframe
                ref={iframeRef}
                title="TabVault Live Extension Sidebar"
                srcDoc={srcDoc}
                className="w-full h-full border-0 block"
                sandbox="allow-scripts allow-downloads allow-same-origin"
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
