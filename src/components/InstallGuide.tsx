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
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#FFFFFF] tracking-[-0.02em]">
              Firefox MV3 Package
            </h3>
            <p className="mt-1 text-xs text-[#A3A3A3]">
              Includes <code className="text-[#FFFFFF]">sidebar_action</code>,{' '}
              <code className="text-[#FFFFFF]">icon.svg</code>, and Gecko data permissions.
            </p>
          </div>
          <a
            href="/downloads/firefox-tabvault.zip"
            download="firefox-tabvault.zip"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            firefox-tabvault.zip
          </a>
        </div>

        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#FFFFFF] tracking-[-0.02em]">
              Chromium MV3 Package
            </h3>
            <p className="mt-1 text-xs text-[#A3A3A3]">
              Chrome, Brave &amp; Edge bundle with <code className="text-[#FFFFFF]">sidePanel</code>{' '}
              and generated 16/48/128 PNG icons.
            </p>
          </div>
          <a
            href="/downloads/chromium-tabvault.zip"
            download="chromium-tabvault.zip"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] bg-[#0A0A0A] hover:bg-[#171717] border border-[#262626] hover:border-[#404040] text-[#FFFFFF] text-xs font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            chromium-tabvault.zip
          </a>
        </div>
      </div>

      {/* Build Commands */}
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#FFFFFF] tracking-[-0.02em]">
          <Terminal className="w-4 h-4 text-[#A3A3A3]" strokeWidth={1.5} />
          Zero-Dependency Build Commands
        </div>
        <p className="mt-1 text-xs text-[#A3A3A3]">
          No <code className="text-[#FFFFFF]">npm install</code> required. Uses only Node.js
          built-in <code className="text-[#FFFFFF]">fs</code>,{' '}
          <code className="text-[#FFFFFF]">path</code>, and{' '}
          <code className="text-[#FFFFFF]">zlib</code> modules.
        </p>

        <pre className="mt-3 p-4 rounded-[4px] bg-[#000000] border border-[#262626] text-xs font-mono text-[#FFFFFF] overflow-x-auto leading-relaxed">
{`cd tabvault
npm run build   # Generates PNG icons, dist/firefox/, dist/chromium/, and both .zip archives
npm run icons   # Regenerate 16x16, 48x48, and 128x128 PNG icons into src/icons/
npm run clean   # Remove dist/ build output`}
        </pre>
      </div>

      {/* Browser-specific Install Steps */}
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
        <div className="flex items-center gap-1 p-2 border-b border-[#262626] bg-[#000000] overflow-x-auto">
          {(['firefox', 'chrome', 'brave', 'edge'] as BrowserTarget[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setBrowser(key)}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                browser === key
                  ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                  : 'text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#141414]'
              }`}
            >
              {INSTALL_STEPS[key].name}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A3A3A3]">
            <span>
              Extensions Page:{' '}
              <code className="text-[#FFFFFF] font-mono">{active.url}</code>
            </span>
            <span className="text-[#525252]" aria-hidden="true">/</span>
            <span>
              Load Target:{' '}
              <code className="text-[#FFFFFF] font-mono">{active.folder}</code>
            </span>
          </div>

          <ol className="space-y-3">
            {active.steps.map((step, index) => (
              <li key={index} className="flex items-start gap-3 text-[13px] text-[#E5E5E5]">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#A3A3A3] mt-0.5 w-6 shrink-0">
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
