import React, { useState } from 'react';
import { Check, Copy, FileCode2, Folder } from 'lucide-react';
import { PROJECT_FILES, RAW_EXTENSION_ASSETS } from '../data/projectFiles';

export function SourceExplorer() {
  const [selectedPath, setSelectedPath] = useState(PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const selectedFile =
    PROJECT_FILES.find((f) => f.path === selectedPath) ?? PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted sandbox
    }
  };

  const groups: { label: string; folderKey: string }[] = [
    { label: 'src/', folderKey: 'src' },
    { label: 'manifests/', folderKey: 'manifests' },
    { label: 'scripts/', folderKey: 'scripts' },
    { label: 'root', folderKey: 'root' },
  ];

  const lines = selectedFile.content.split('\n');

  return (
    <div className="space-y-6">
      {/* Generated Icons Verification Row */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Generated Zero-Dependency Icon Assets
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Vector <code className="text-slate-300">src/icon.svg</code> paired with PNG icons
            generated directly by <code className="text-slate-300">scripts/generate-icons.js</code>{' '}
            using Node.js built-in <code className="text-slate-300">zlib</code> and{' '}
            <code className="text-slate-300">fs</code>.
          </p>
        </div>

        <div className="flex items-end gap-5 shrink-0">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="w-14 h-14 flex items-center justify-center rounded-lg bg-[#0b1222] border border-slate-800"
              dangerouslySetInnerHTML={{ __html: RAW_EXTENSION_ASSETS.iconSvg }}
            />
            <span className="text-[11px] font-mono text-slate-400">icon.svg</span>
          </div>

          {([128, 48, 16] as const).map((size) => (
            <div key={size} className="flex flex-col items-center gap-1.5">
              <div className="w-14 h-14 flex items-center justify-center rounded-lg bg-[#0b1222] border border-slate-800">
                <img
                  src={RAW_EXTENSION_ASSETS.icons[size]}
                  alt={`TabVault ${size}x${size} PNG icon`}
                  width={Math.min(size, 44)}
                  height={Math.min(size, 44)}
                  className="block"
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {size}×{size}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* File Tree + Code Reader */}
      <div className="border border-slate-800 rounded-xl overflow-hidden bg-[#0f172a] grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] min-h-[600px]">
        {/* Left Tree */}
        <nav
          aria-label="TabVault project files"
          className="border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0b1222] p-3 space-y-4 overflow-y-auto"
        >
          <div className="px-2 pt-1 flex items-center gap-2 text-xs font-semibold text-slate-200 font-mono">
            <Folder className="w-3.5 h-3.5 text-emerald-400" />
            tabvault/
          </div>

          {groups.map((group) => {
            const files = PROJECT_FILES.filter((f) => f.folder === group.folderKey);
            return (
              <div key={group.folderKey} className="space-y-1">
                {group.folderKey !== 'root' && (
                  <div className="px-2 text-[11px] font-mono text-slate-500">
                    {group.label}
                  </div>
                )}
                {files.map((file) => {
                  const isActive = file.path === selectedFile.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left text-xs font-mono transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                      }`}
                    >
                      <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span className="truncate">{file.name}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Right Code Viewer */}
        <div className="flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-slate-800 bg-[#0f172a]">
            <div className="min-w-0">
              <div className="text-sm font-mono font-medium text-slate-100 truncate">
                {selectedFile.path}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 truncate">
                {selectedFile.summary}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {lines.length} lines
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy File
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-[#0b1120] p-4 max-h-[600px]">
            <pre className="text-xs leading-relaxed font-mono text-slate-200">
              {lines.map((line, i) => (
                <div key={i} className="table-row">
                  <span className="table-cell select-none pr-4 text-right text-slate-600 tabular-nums w-10">
                    {i + 1}
                  </span>
                  <span className="table-cell whitespace-pre">{line || ' '}</span>
                </div>
              ))}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
