import React, { useState } from 'react';
import { ExtensionSimulator } from './components/ExtensionSimulator';
import { SourceExplorer } from './components/SourceExplorer';
import { InstallGuide } from './components/InstallGuide';

type ActiveSection = 'simulator' | 'source' | 'install';

export default function App() {
  const [section, setSection] = useState<ActiveSection>('simulator');

  return (
    <div className="min-h-screen tv-dot-grid text-[#09090B] flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-black/10">
        <div className="max-w-[1380px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setSection('simulator')}
            className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="58" height="58" rx="10" fill="#09090B" />
              <rect x="14" y="16" width="36" height="7" rx="2" fill="#FFFFFF" />
              <rect x="14" y="28.5" width="26" height="7" rx="2" fill="#A1A1AA" />
              <rect x="14" y="41" width="18" height="7" rx="2" fill="#52525B" />
            </svg>
            TabVault
          </button>

          {/* Zone 2: Clean single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 text-[13px] font-medium"
          >
            <button
              type="button"
              onClick={() => setSection('simulator')}
              className={`h-14 border-b-2 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'simulator'
                  ? 'border-[#09090B] text-[#09090B]'
                  : 'border-transparent text-[#71717A] hover:text-[#09090B]'
              }`}
            >
              Live Simulator
            </button>
            <button
              type="button"
              onClick={() => setSection('source')}
              className={`h-14 border-b-2 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'source'
                  ? 'border-[#09090B] text-[#09090B]'
                  : 'border-transparent text-[#71717A] hover:text-[#09090B]'
              }`}
            >
              Source Files
            </button>
            <button
              type="button"
              onClick={() => setSection('install')}
              className={`h-14 border-b-2 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'install'
                  ? 'border-[#09090B] text-[#09090B]'
                  : 'border-transparent text-[#71717A] hover:text-[#09090B]'
              }`}
            >
              Install Guide
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <a
              href="/downloads/chromium-tabvault.zip"
              download="chromium-tabvault.zip"
              className="inline-flex items-center px-3.5 py-2 rounded-[5px] bg-[#09090B] hover:bg-[#27272A] text-[#FFFFFF] text-xs font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
            >
              Download Bundle
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-6 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/10">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#09090B] text-balance">
              {section === 'simulator' && 'Zero-RAM Frosted-Glass Floating Tab Manager'}
              {section === 'source' && 'Zero-Dependency Extension Source Tree'}
              {section === 'install' && 'Cross-Browser Packaging & Installation'}
            </h1>
            <p className="mt-1.5 text-[13px] text-[#52525B] max-w-2xl">
              {section === 'simulator' &&
                'Drag the floating frosted-glass TabVault widget anywhere across the simulated browser viewport, minimize it into a corner pill, or stash and freeze open tabs.'}
              {section === 'source' &&
                'Inspect every v1.1.0 file in tabvault/ — isolated Shadow DOM content script, MV3 background worker, AMO 0-warning manifests, and zero-dependency Node.js build scripts.'}
              {section === 'install' &&
                'Download pre-built v1.1.0 Manifest V3 archives or build locally from source for Firefox 140+, Google Chrome, Brave, and Microsoft Edge.'}
            </p>
          </div>
          <div className="text-xs font-mono text-[#52525B] flex items-center gap-2 shrink-0">
            <span>v1.1.0</span>
            <span className="text-[#A1A1AA]" aria-hidden="true">/</span>
            <span>Manifest V3</span>
            <span className="text-[#A1A1AA]" aria-hidden="true">/</span>
            <span>0 Dependencies</span>
          </div>
        </div>

        {section === 'simulator' && <ExtensionSimulator />}
        {section === 'source' && <SourceExplorer />}
        {section === 'install' && <InstallGuide />}
      </main>
    </div>
  );
}
