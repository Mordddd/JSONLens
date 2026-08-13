import { useEffect, useState } from 'react';
import { X, Download, Copy, FileText } from 'lucide-react';
import { useJsonStore } from '../../store/jsonStore';
import { useToastStore } from '../ui/Toast';
import { formatJson, minifyJson } from '../../utils/json/parser';

type FormatChoice = '2' | '4' | 'tab' | 'min';

const FORMATS: { value: FormatChoice; label: string }[] = [
  { value: '2', label: 'Formatted (2 spaces)' },
  { value: '4', label: 'Formatted (4 spaces)' },
  { value: 'tab', label: 'Formatted (tabs)' },
  { value: 'min', label: 'Minified' },
];

export const ExportModal = ({ onClose }: { onClose: () => void }) => {
  const raw = useJsonStore((s) => s.raw);
  const filename = useJsonStore((s) => s.filename);
  const setFilename = useJsonStore((s) => s.setFilename);
  const pushToast = useToastStore((s) => s.push);

  const [name, setName] = useState(filename);
  const [fmt, setFmt] = useState<FormatChoice>('2');

  useEffect(() => {
    setName(filename);
  }, [filename]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const buildOutput = (): { ok: true; text: string } | { ok: false; error: string } => {
    if (fmt === 'min') {
      try {
        return { ok: true, text: minifyJson(raw) };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : 'Invalid JSON' };
      }
    }
    try {
      return { ok: true, text: formatJson(raw, fmt) };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  };

  const ensureJsonExt = (n: string) => (n.toLowerCase().endsWith('.json') ? n : `${n}.json`);

  const handleCopy = async () => {
    const out = buildOutput();
    if (!out.ok) {
      pushToast(out.error, 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(out.text);
      setFilename(ensureJsonExt(name));
      pushToast('Copied to clipboard', 'success');
      onClose();
    } catch {
      pushToast('Copy failed', 'error');
    }
  };

  const handleDownload = () => {
    const out = buildOutput();
    if (!out.ok) {
      pushToast(out.error, 'error');
      return;
    }
    const finalName = ensureJsonExt(name);
    const blob = new Blob([out.text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFilename(finalName);
    pushToast(`Downloaded ${finalName}`, 'success');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[480px] rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 h-12 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-2 text-sm font-medium">
            <FileText size={14} className="text-gray-500" />
            Export JSON
          </div>
          <button
            onClick={onClose}
            className="h-7 w-7 inline-flex items-center justify-center rounded text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4">
          <div>
            <label className="block text-[10px] uppercase tracking-wide text-gray-500 mb-1.5">
              Filename
            </label>
            <div className="flex">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setName(ensureJsonExt(name))}
                spellCheck={false}
                className="flex-1 h-8 px-2.5 rounded-l text-[13px] font-mono bg-white dark:bg-gray-950 border border-r-0 border-gray-200 dark:border-gray-800 focus:outline-none focus:border-blue-500"
              />
              <span className="inline-flex items-center px-2.5 h-8 rounded-r text-[11px] font-mono text-gray-500 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                .json
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wide text-gray-500 mb-1.5">
              Format
            </label>
            <div className="flex flex-col gap-1">
              {FORMATS.map((f) => (
                <label
                  key={f.value}
                  className={`flex items-center gap-2 px-2.5 h-8 rounded text-[13px] cursor-pointer transition-colors ${
                    fmt === f.value
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="export-format"
                    value={f.value}
                    checked={fmt === f.value}
                    onChange={() => setFmt(f.value)}
                    className="accent-blue-600"
                  />
                  <span>{f.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 h-12 border-t border-gray-200 dark:border-gray-800">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded text-xs text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <Copy size={12} />
            Copy to Clipboard
          </button>
          <div className="flex-1" />
          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded text-xs text-white bg-blue-600 hover:bg-blue-700"
          >
            <Download size={12} />
            Download .json
          </button>
        </div>
      </div>
    </div>
  );
};
