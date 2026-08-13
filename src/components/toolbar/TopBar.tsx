import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Braces,
  WandSparkles,
  Minimize2,
  CircleCheck,
  Copy,
  Download,
  Sun,
  Moon,
} from 'lucide-react';
import { useJsonStore } from '../../store/jsonStore';

const ICON_SIZE = 14;

const btn =
  'inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors';

const ToolBtn = ({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={btn}
  >
    {children}
  </button>
);

export const TopBar = () => {
  const filename = useJsonStore((s) => s.filename);
  const setFilename = useJsonStore((s) => s.setFilename);
  const format = useJsonStore((s) => s.format);
  const minify = useJsonStore((s) => s.minify);
  const theme = useJsonStore((s) => s.theme);
  const setTheme = useJsonStore((s) => s.setTheme);

  const [toast, setToast] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 1800);
  }, []);

  const handleCopy = useCallback(async () => {
    const { raw, parsed } = useJsonStore.getState();
    const text = parsed !== null ? JSON.stringify(parsed, null, 2) : raw;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied JSON');
    } catch {
      showToast('Copy failed');
    }
  }, [showToast]);

  const handleDownload = useCallback(() => {
    const { raw, filename: fn } = useJsonStore.getState();
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fn || 'document.json';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-[#0b1220]">
      {/* Left: Logo */}
      <div className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
        <Braces size={16} className="text-blue-500" />
        <span className="text-[13px] font-semibold tracking-tight">JSON Lens</span>
      </div>

      {/* Center: filename pill */}
      <div className="mx-auto flex h-7 w-72 items-center rounded-md border border-gray-200 bg-gray-50 px-2 dark:border-gray-800 dark:bg-gray-900">
        <input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          spellCheck={false}
          aria-label="Filename"
          className="h-full w-full bg-transparent font-mono text-xs text-gray-800 outline-none placeholder:text-gray-400 dark:text-gray-200"
          placeholder="untitled.json"
        />
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1">
        <ToolBtn label="Format" onClick={format}>
          <WandSparkles size={ICON_SIZE} />
        </ToolBtn>
        <ToolBtn label="Minify" onClick={minify}>
          <Minimize2 size={ICON_SIZE} />
        </ToolBtn>
        <ToolBtn label="Validate" onClick={() => document.querySelector<HTMLElement>('.cm-editor')?.focus()}>
          <CircleCheck size={ICON_SIZE} />
        </ToolBtn>
        <ToolBtn label="Copy" onClick={handleCopy}>
          <Copy size={ICON_SIZE} />
        </ToolBtn>
        <ToolBtn label="Download" onClick={handleDownload}>
          <Download size={ICON_SIZE} />
        </ToolBtn>
        <ToolBtn
          label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun size={ICON_SIZE} /> : <Moon size={ICON_SIZE} />}
        </ToolBtn>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-12 -translate-x-1/2 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
        >
          {toast}
        </div>
      )}
    </header>
  );
};

export default TopBar;
