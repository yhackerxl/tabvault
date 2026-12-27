import React, { useState } from 'react';
import { ExtensionSimulator } from './components/ExtensionSimulator';
import { SourceExplorer } from './components/SourceExplorer';
import { InstallGuide } from './components/InstallGuide';

type ActiveSection = 'simulator' | 'source' | 'install';

export default function App() {
  const [section, setSection] = useState<ActiveSection>('simulator');

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-20 bg-[#0b1120]/95 backdrop-blur border-b border-slate-800/90">
        <div className="max-w-[1380px] mx-auto px-6 h-15 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark (single line) */}
          <button
            type="button"
            onClick={() => setSection('simulator')}
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="3"
                width="58"
                height="58"
                rx="14"
                fill="#0f172a"
                stroke="#10b981"
                strokeWidth="4"
              />
              <rect x="14" y="16" width="36" height="8" rx="4" fill="#10b981" />
              <rect x="14" y="28" width="28" height="8" rx="4" fill="#38bdf8" />
              <rect x="14" y="40" width="20" height="8" rx="4" fill="#94a3b8" />
            </svg>
            TabVault
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setSection('simulator')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'simulator'
                  ? 'border-emerald-400 text-slate-100'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Live Simulator
            </button>
            <button
              type="button"
              onClick={() => setSection('source')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'source'
                  ? 'border-emerald-400 text-slate-100'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Source Files
            </button>
            <button
              type="button"
              onClick={() => setSection('install')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'install'
                  ? 'border-emerald-400 text-slate-100'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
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
              className="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Download Bundle
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-6 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 text-balance">
              {section === 'simulator' && 'Zero-RAM Vertical Tab Manager for Developers'}
              {section === 'source' && 'Zero-Dependency Extension Source Tree'}
              {section === 'install' && 'Cross-Browser Packaging & Installation'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
              {section === 'simulator' &&
                'Test the real vanilla JavaScript TabVault sidebar live against simulated developer tabs, memory reclamation, auto-tagging, and inline notes.'}
              {section === 'source' &&
                'Inspect every file in tabvault/ — pure HTML, CSS, JavaScript, Manifest V3 configs, and Node.js built-in build scripts with zero npm dependencies.'}
              {section === 'install' &&
                'Download pre-built Manifest V3 archives or build locally from source for Firefox, Google Chrome, Brave, and Microsoft Edge.'}
            </p>
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-2 shrink-0">
            <span>Manifest V3</span>
            <span aria-hidden="true">·</span>
            <span>0 Dependencies</span>
            <span aria-hidden="true">·</span>
            <span>MIT License</span>
          </div>
        </div>

        {section === 'simulator' && <ExtensionSimulator />}
        {section === 'source' && <SourceExplorer />}
        {section === 'install' && <InstallGuide />}
      </main>
    </div>
  );
}
