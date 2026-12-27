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
    name: 'Mozilla Firefox (140+)',
    url: 'about:debugging#/runtime/this-firefox',
    folder: 'tabvault/dist/firefox/manifest.json',
    steps: [
      'Run npm run build inside tabvault/ to build dist/firefox/ and dist/firefox-tabvault.zip (v1.1.0).',
      'Open about:debugging#/runtime/this-firefox in Firefox.',
      'Click "Load Temporary Add-on..." and select tabvault/dist/firefox/manifest.json.',
      'Press Alt+V or click the TabVault toolbar icon on any webpage to open the frosted-glass floating widget.',
    ],
  },
  chrome: {
    name: 'Google Chrome',
    url: 'chrome://extensions',
    folder: 'tabvault/dist/chromium',
    steps: [
      'Run npm run build inside tabvault/ to generate PNG icons and dist/chromium/ (v1.1.0).',
      'Open chrome://extensions and enable Developer mode in the top-right corner.',
      'Click "Load unpacked" and choose the tabvault/dist/chromium folder.',
      'Pin TabVault to the toolbar and click the icon or press Alt+V on any webpage to launch the floating widget.',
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
      'Click the TabVault icon or press Alt+V to toggle the draggable frosted-glass widget.',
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
      'Click the TabVault icon or press Alt+V to open the floating widget.',
    ],
  },
};

export function InstallGuide() {
  const [browser, setBrowser] = useState<BrowserTarget>('firefox');
  const active = INSTALL_STEPS[browser];

  return (
    <div className="space-y-5">
      {/* Pre-built v1.1.0 Bundles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-black/12 rounded-[8px] p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#09090B] tracking-[-0.02em]">
              Firefox MV3 Package (v1.1.0)
            </h3>
            <p className="mt-1 text-xs text-[#52525B]">
              Shadow DOM floating widget, <code className="text-[#09090B]">gecko 140.0+</code> &amp;{' '}
              <code className="text-[#09090B]">gecko_android 142.0+</code> for 0 AMO warnings.
            </p>
          </div>
          <a
            href="/downloads/firefox-tabvault.zip"
            download="firefox-tabvault.zip"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[5px] bg-[#09090B] hover:bg-[#27272A] text-[#FFFFFF] text-xs font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            firefox-tabvault.zip
          </a>
        </div>

        <div className="bg-white border border-black/12 rounded-[8px] p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#09090B] tracking-[-0.02em]">
              Chromium MV3 Package (v1.1.0)
            </h3>
            <p className="mt-1 text-xs text-[#52525B]">
              Chrome, Brave &amp; Edge bundle with <code className="text-[#09090B]">content.js</code>{' '}
              floating widget and generated 16/48/128 PNG icons.
            </p>
          </div>
          <a
            href="/downloads/chromium-tabvault.zip"
            download="chromium-tabvault.zip"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[5px] bg-white/75 hover:bg-white border border-black/14 hover:border-black/28 text-[#09090B] text-xs font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            chromium-tabvault.zip
          </a>
        </div>
      </div>

      {/* Build Commands */}
      <div className="bg-white border border-black/12 rounded-[8px] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#09090B] tracking-[-0.02em]">
          <Terminal className="w-4 h-4 text-[#52525B]" strokeWidth={1.5} />
          Zero-Dependency Build Commands
        </div>
        <p className="mt-1 text-xs text-[#52525B]">
          No <code className="text-[#09090B]">npm install</code> required. Uses only Node.js
          built-in <code className="text-[#09090B]">fs</code>,{' '}
          <code className="text-[#09090B]">path</code>, and{' '}
          <code className="text-[#09090B]">zlib</code> modules.
        </p>

        <pre className="mt-3 p-4 rounded-[6px] bg-[#FAFAFA] border border-black/10 text-xs font-mono text-[#09090B] overflow-x-auto leading-relaxed">
{`cd tabvault
npm run build   # Generates PNG icons, dist/firefox/, dist/chromium/, and both v1.1.0 .zip archives
npm run icons   # Regenerate 16x16, 48x48, and 128x128 PNG icons into src/icons/
npm run clean   # Remove dist/ build output`}
        </pre>
      </div>

      {/* Browser-specific Install Steps */}
      <div className="bg-white border border-black/12 rounded-[8px] overflow-hidden">
        <div className="flex items-center gap-1 p-2 border-b border-black/10 bg-[#FAFAFA] overflow-x-auto">
          {(['firefox', 'chrome', 'brave', 'edge'] as BrowserTarget[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setBrowser(key)}
              className={`px-3 py-1.5 rounded-[5px] text-xs font-medium transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                browser === key
                  ? 'bg-[#09090B] text-[#FFFFFF] font-semibold'
                  : 'text-[#52525B] hover:text-[#09090B] hover:bg-black/5'
              }`}
            >
              {INSTALL_STEPS[key].name}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52525B]">
            <span>
              Extensions Page:{' '}
              <code className="text-[#09090B] font-mono">{active.url}</code>
            </span>
            <span className="text-[#A1A1AA]" aria-hidden="true">/</span>
            <span>
              Load Target:{' '}
              <code className="text-[#09090B] font-mono">{active.folder}</code>
            </span>
          </div>

          <ol className="space-y-3">
            {active.steps.map((step, index) => (
              <li key={index} className="flex items-start gap-3 text-[13px] text-[#09090B]">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#71717A] mt-0.5 w-6 shrink-0">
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
