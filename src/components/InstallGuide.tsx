import React, { useState } from 'react';
import { Download, Terminal } from 'lucide-react';

type BrowserTarget = 'firefox' | 'chrome' | 'brave' | 'edge';

const INSTALL_STEPS: Record<
  BrowserTarget,
  {
    name: string;
    url: string;
    folder: string;
    steps: string[];
  }
> = {
  firefox: {
    name: 'Mozilla Firefox (121+)',
    url: 'about:debugging#/runtime/this-firefox',
    folder: 'tabvault/dist/firefox/manifest.json',
    steps: [
      'Run npm run build inside tabvault/ to generate dist/firefox/.',
      'Open about:debugging#/runtime/this-firefox in Firefox.',
      'Click "Load Temporary Add-on..." and select tabvault/dist/firefox/manifest.json.',
      'Click the TabVault toolbar icon or press Alt+V to toggle the vertical sidebar.',
    ],
  },
  chrome: {
    name: 'Google Chrome',
    url: 'chrome://extensions',
    folder: 'tabvault/dist/chromium',
    steps: [
      'Run npm run build inside tabvault/ to generate PNG icons and dist/chromium/.',
      'Open chrome://extensions and enable Developer mode in the top-right corner.',
      'Click "Load unpacked" and choose the tabvault/dist/chromium folder.',
      'Pin TabVault to the toolbar and click the icon or press Alt+V to open the side panel.',
    ],
  },
  brave: {
    name: 'Brave Browser',
    url: 'brave://extensions',
    folder: 'tabvault/dist/chromium',
    steps: [
      'Run npm run build inside tabvault/.',
      'Open brave://extensions and enable Developer mode.',
      'Click "Load unpacked" and select tabvault/dist/chromium.',
      'Click the TabVault icon or press Alt+V to launch the side panel.',
    ],
  },
  edge: {
    name: 'Microsoft Edge',
    url: 'edge://extensions',
    folder: 'tabvault/dist/chromium',
    steps: [
      'Run npm run build inside tabvault/.',
      'Open edge://extensions and toggle Developer mode in the left navigation.',
      'Click "Load unpacked" and select tabvault/dist/chromium.',
      'Click the TabVault icon or press Alt+V to open the side panel.',
    ],
  },
};

export function InstallGuide() {
  const [browser, setBrowser] = useState<BrowserTarget>('firefox');
  const active = INSTALL_STEPS[browser];

  return (
    <div className="space-y-6">
      {/* Pre-built Bundles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Firefox MV3 Package
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Includes <code className="text-slate-300">sidebar_action</code>,{' '}
              <code className="text-slate-300">icon.svg</code>, and Gecko data permissions.
            </p>
          </div>
          <a
            href="/downloads/firefox-tabvault.zip"
            download="firefox-tabvault.zip"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            firefox-tabvault.zip
          </a>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Chromium MV3 Package
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Chrome, Brave &amp; Edge bundle with <code className="text-slate-300">sidePanel</code>{' '}
              and generated 16/48/128 PNG icons.
            </p>
          </div>
          <a
            href="/downloads/chromium-tabvault.zip"
            download="chromium-tabvault.zip"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            chromium-tabvault.zip
          </a>
        </div>
      </div>

      {/* Build Commands */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Terminal className="w-4 h-4 text-emerald-400" />
          Zero-Dependency Build Commands
        </div>
        <p className="mt-1 text-xs text-slate-400">
          No <code className="text-slate-300">npm install</code> required. Uses only Node.js
          built-in <code className="text-slate-300">fs</code>,{' '}
          <code className="text-slate-300">path</code>, and{' '}
          <code className="text-slate-300">zlib</code> modules.
        </p>

        <pre className="mt-3 p-4 rounded-lg bg-[#0b1222] border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
{`cd tabvault
npm run build   # Generates PNG icons, dist/firefox/, dist/chromium/, and both .zip archives
npm run icons   # Regenerate 16x16, 48x48, and 128x128 PNG icons into src/icons/
npm run clean   # Remove dist/ build output`}
        </pre>
      </div>

      {/* Browser-specific Install Steps */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-hidden">
        <div className="flex items-center gap-1 p-2 border-b border-slate-800 bg-[#0b1222] overflow-x-auto">
          {(['firefox', 'chrome', 'brave', 'edge'] as BrowserTarget[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setBrowser(key)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                browser === key
                  ? 'bg-slate-800 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {INSTALL_STEPS[key].name}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>
              Extensions Page:{' '}
              <code className="text-slate-200 font-mono">{active.url}</code>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Load Target:{' '}
              <code className="text-emerald-300 font-mono">{active.folder}</code>
            </span>
          </div>

          <ol className="space-y-3">
            {active.steps.map((step, index) => (
              <li key={index} className="flex items-start gap-3 text-sm text-slate-200">
                <span className="font-mono tabular-nums text-xs font-semibold text-emerald-400 mt-0.5 w-5 shrink-0">
                  0{index + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
