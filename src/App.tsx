import React, { useState } from 'react';
import { ExtensionSimulator } from './components/ExtensionSimulator';
import { SourceExplorer } from './components/SourceExplorer';
import { InstallGuide } from './components/InstallGuide';

type ActiveSection = 'simulator' | 'source' | 'install';

export default function App() {
  const [section, setSection] = useState<ActiveSection>('simulator');

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-20 bg-[#000000] border-b border-[#262626]">
        <div className="max-w-[1380px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Monochrome geometric logo + single-line wordmark */}
          <button
            type="button"
            onClick={() => setSection('simulator')}
            className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] text-[#FFFFFF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="3"
                width="58"
                height="58"
                rx="8"
                fill="#000000"
                stroke="#FFFFFF"
                strokeWidth="3.5"
              />
              <rect x="14" y="16" width="36" height="7" rx="1.5" fill="#FFFFFF" />
              <rect x="14" y="28.5" width="26" height="7" rx="1.5" fill="#A3A3A3" />
              <rect x="14" y="41" width="18" height="7" rx="1.5" fill="#525252" />
            </svg>
            TabVault
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 text-[13px] font-medium"
          >
            <button
              type="button"
              onClick={() => setSection('simulator')}
              className={`h-14 border-b transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'simulator'
                  ? 'border-[#FFFFFF] text-[#FFFFFF]'
                  : 'border-transparent text-[#A3A3A3] hover:text-[#FFFFFF]'
              }`}
            >
              Live Simulator
            </button>
            <button
              type="button"
              onClick={() => setSection('source')}
              className={`h-14 border-b transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'source'
                  ? 'border-[#FFFFFF] text-[#FFFFFF]'
                  : 'border-transparent text-[#A3A3A3] hover:text-[#FFFFFF]'
              }`}
            >
              Source Files
            </button>
            <button
              type="button"
              onClick={() => setSection('install')}
              className={`h-14 border-b transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'install'
                  ? 'border-[#FFFFFF] text-[#FFFFFF]'
                  : 'border-transparent text-[#A3A3A3] hover:text-[#FFFFFF]'
              }`}
            >
              Install Guide
            </button>
          </nav>

          {/* Zone 3: 1 primary monochrome CTA */}
          <div className="shrink-0">
            <a
              href="/downloads/chromium-tabvault.zip"
              download="chromium-tabvault.zip"
              className="inline-flex items-center px-3.5 py-2 rounded-[4px] bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
            >
              Download Bundle
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-6 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#262626]">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#FFFFFF] text-balance">
              {section === 'simulator' && 'Zero-RAM Vertical Tab Manager'}
              {section === 'source' && 'Zero-Dependency Extension Source Tree'}
              {section === 'install' && 'Cross-Browser Packaging & Installation'}
            </h1>
            <p className="mt-1.5 text-[13px] text-[#A3A3A3] max-w-2xl">
              {section === 'simulator' &&
                'Live sandbox running the unmodified vanilla JavaScript TabVault sidebar against simulated developer tabs, memory reclamation, auto-tagging, and inline notes.'}
              {section === 'source' &&
                'Inspect every file in tabvault/ — pure HTML, CSS, JavaScript, Manifest V3 configs, and Node.js built-in build scripts with zero npm dependencies.'}
              {section === 'install' &&
                'Download pre-built Manifest V3 archives or build locally from source for Firefox, Google Chrome, Brave, and Microsoft Edge.'}
            </p>
          </div>
          <div className="text-xs font-mono text-[#A3A3A3] flex items-center gap-2 shrink-0">
            <span>Manifest V3</span>
            <span className="text-[#525252]" aria-hidden="true">/</span>
            <span>0 Dependencies</span>
            <span className="text-[#525252]" aria-hidden="true">/</span>
            <span>MIT</span>
          </div>
        </div>

        {section === 'simulator' && <ExtensionSimulator />}
        {section === 'source' && <SourceExplorer />}
        {section === 'install' && <InstallGuide />}
      </main>
    </div>
  );
}
