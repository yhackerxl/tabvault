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
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-sm font-semibold text-[#FFFFFF] tracking-[-0.02em]">
            Generated Monochrome Icon Assets
          </h2>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Vector <code className="text-[#FFFFFF]">src/icon.svg</code> paired with PNG icons
            generated directly by <code className="text-[#FFFFFF]">scripts/generate-icons.js</code>{' '}
            using Node.js built-in <code className="text-[#FFFFFF]">zlib</code> and{' '}
            <code className="text-[#FFFFFF]">fs</code>.
          </p>
        </div>

        <div className="flex items-end gap-5 shrink-0">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="w-14 h-14 flex items-center justify-center rounded-[4px] bg-[#000000] border border-[#262626]"
              dangerouslySetInnerHTML={{ __html: RAW_EXTENSION_ASSETS.iconSvg }}
            />
            <span className="text-[11px] font-mono text-[#A3A3A3]">icon.svg</span>
          </div>

          {([128, 48, 16] as const).map((size) => (
            <div key={size} className="flex flex-col items-center gap-1.5">
              <div className="w-14 h-14 flex items-center justify-center rounded-[4px] bg-[#000000] border border-[#262626]">
                <img
                  src={RAW_EXTENSION_ASSETS.icons[size]}
                  alt={`TabVault ${size}x${size} PNG icon`}
                  width={Math.min(size, 44)}
                  height={Math.min(size, 44)}
                  className="block"
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[#A3A3A3]">
                {size}×{size}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* File Tree + Code Reader */}
      <div className="border border-[#262626] rounded-[6px] overflow-hidden bg-[#000000] grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] min-h-[600px]">
        {/* Left Tree */}
        <nav
          aria-label="TabVault project files"
          className="border-b lg:border-b-0 lg:border-r border-[#262626] bg-[#0A0A0A] p-3 space-y-4 overflow-y-auto"
        >
          <div className="px-2 pt-1 flex items-center gap-2 text-xs font-semibold text-[#FFFFFF] font-mono">
            <Folder className="w-3.5 h-3.5 text-[#A3A3A3]" strokeWidth={1.5} />
            tabvault/
          </div>

          {groups.map((group) => {
            const files = PROJECT_FILES.filter((f) => f.folder === group.folderKey);
            return (
              <div key={group.folderKey} className="space-y-0.5">
                {group.folderKey !== 'root' && (
                  <div className="px-2 py-1 text-[11px] font-mono text-[#525252]">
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
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] text-left text-xs font-mono transition-colors duration-100 cursor-pointer ${
                        isActive
                          ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                          : 'text-[#A3A3A3] hover:bg-[#141414] hover:text-[#FFFFFF]'
                      }`}
                    >
                      <FileCode2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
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
          <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-[#262626] bg-[#0A0A0A]">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-[#FFFFFF] truncate">
                {selectedFile.path}
              </div>
              <div className="text-xs text-[#A3A3A3] mt-0.5 truncate">
                {selectedFile.summary}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-mono tabular-nums text-[#525252]">
                {lines.length} lines
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#0A0A0A] hover:bg-[#171717] border border-[#262626] hover:border-[#404040] text-xs font-medium text-[#FFFFFF] transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Copy File
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-[#000000] p-4 max-h-[600px]">
            <pre className="text-xs leading-relaxed font-mono text-[#E5E5E5]">
              {lines.map((line, i) => (
                <div key={i} className="table-row">
                  <span className="table-cell select-none pr-4 text-right text-[#525252] tabular-nums w-10">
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
