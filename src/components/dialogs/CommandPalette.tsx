import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Wand,
  Minimize2,
  CircleCheck,
  Copy,
  Route,
  CloudDownload,
  Download,
  SunMoon,
  Maximize2,
  Minimize,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { useJsonStore } from '../../store/jsonStore';
import { useToastStore } from '../ui/Toast';
import { SAMPLES } from '../../utils/json/samples';
import { formatJson, minifyJson } from '../../utils/json/parser';
import type { LucideIcon } from 'lucide-react';

type Cmd = {
  id: string;
  label: string;
  Icon: LucideIcon;
  hint?: string;
  disabled?: boolean;
  group: 'edit' | 'load' | 'view';
  run: () => void;
};

export const CommandPalette = ({ onClose }: { onClose: () => void }) => {
  const format = useJsonStore((s) => s.format);
  const minify = useJsonStore((s) => s.minify);
  const setTheme = useJsonStore((s) => s.setTheme);
  const theme = useJsonStore((s) => s.theme);
  const expandAll = useJsonStore((s) => s.expandAll);
  const collapseAll = useJsonStore((s) => s.collapseAll);
  const loadSample = useJsonStore((s) => s.loadSample);
  const raw = useJsonStore((s) => s.raw);
  const selectedNode = useJsonStore((s) => s.selectedNode);
  const pushToast = useToastStore((s) => s.push);

  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const downloadRaw = (text: string, name: string) => {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const commands = useMemo<Cmd[]>(() => {
    const edit: Cmd[] = [
      {
        id: 'format',
        label: 'Format JSON',
        Icon: Wand,
        hint: '⏎',
        group: 'edit',
        run: () => {
          format();
          pushToast('Formatted', 'success');
          onClose();
        },
      },
      {
        id: 'minify',
        label: 'Minify JSON',
        Icon: Minimize2,
        hint: '⏎',
        group: 'edit',
        run: () => {
          minify();
          pushToast('Minified', 'success');
          onClose();
        },
      },
      {
        id: 'validate',
        label: 'Validate JSON',
        Icon: CircleCheck,
        hint: '⏎',
        group: 'edit',
        run: () => {
          onClose();
          const el = document.querySelector('[data-editor-root]');
          if (el instanceof HTMLElement) el.focus();
        },
      },
      {
        id: 'copy',
        label: 'Copy JSON',
        Icon: Copy,
        hint: '⏎',
        group: 'edit',
        run: () => {
          navigator.clipboard.writeText(raw).then(
            () => pushToast('Copied to clipboard', 'success'),
            () => pushToast('Copy failed', 'error'),
          );
          onClose();
        },
      },
      {
        id: 'copy-path',
        label: 'Copy Path',
        Icon: Route,
        hint: '⏎',
        group: 'edit',
        disabled: !selectedNode,
        run: () => {
          if (!selectedNode) return;
          navigator.clipboard.writeText(selectedNode.path).then(
            () => pushToast('Copied path', 'success'),
            () => pushToast('Copy failed', 'error'),
          );
          onClose();
        },
      },
      {
        id: 'download-formatted',
        label: 'Download formatted JSON',
        Icon: CloudDownload,
        hint: '⏎',
        group: 'edit',
        run: () => {
          try {
            const text = formatJson(raw, '2');
            downloadRaw(text, 'formatted.json');
            pushToast('Downloaded', 'success');
          } catch {
            pushToast('Invalid JSON', 'error');
          }
          onClose();
        },
      },
      {
        id: 'download-minified',
        label: 'Download minified JSON',
        Icon: Download,
        hint: '⏎',
        group: 'edit',
        run: () => {
          try {
            const text = minifyJson(raw);
            downloadRaw(text, 'minified.json');
            pushToast('Downloaded', 'success');
          } catch {
            pushToast('Invalid JSON', 'error');
          }
          onClose();
        },
      },
    ];

    const load: Cmd[] = SAMPLES.map((s) => ({
      id: `sample-${s.name}`,
      label: `Load Example: ${s.name}`,
      Icon: FileText,
      hint: '⏎',
      group: 'load',
      run: () => {
        loadSample(s.raw, s.name);
        pushToast(`Loaded ${s.name}`, 'success');
        onClose();
      },
    }));

    const view: Cmd[] = [
      {
        id: 'theme',
        label: 'Toggle Theme',
        Icon: SunMoon,
        hint: '⏎',
        group: 'view',
        run: () => {
          setTheme(theme === 'dark' ? 'light' : 'dark');
          onClose();
        },
      },
      {
        id: 'expand-all',
        label: 'Expand All',
        Icon: Maximize2,
        hint: '⏎',
        group: 'view',
        run: () => {
          expandAll();
          onClose();
        },
      },
      {
        id: 'collapse-all',
        label: 'Collapse All',
        Icon: Minimize,
        hint: '⏎',
        group: 'view',
        run: () => {
          collapseAll();
          onClose();
        },
      },
    ];

    return [...edit, ...load, ...view];
  }, [format, minify, setTheme, theme, expandAll, collapseAll, loadSample, raw, selectedNode, pushToast, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => c.label.toLowerCase().includes(q));
  }, [query, commands]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (active >= filtered.length) setActive(Math.max(0, filtered.length - 1));
  }, [active, filtered.length]);

  useEffect(() => {
    const item = listRef.current?.querySelector(`[data-cmd-idx="${active}"]`);
    if (item instanceof HTMLElement) item.scrollIntoView({ block: 'nearest' });
  }, [active]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => Math.min(filtered.length - 1, a + 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = filtered[active];
        if (cmd && !cmd.disabled) cmd.run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, filtered, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/40 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[520px] rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-3 h-11 border-b border-gray-200 dark:border-gray-800">
          <Search size={14} className="text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command..."
            className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-gray-400"
          />
          <kbd className="text-[10px] font-mono text-gray-400 border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5">
            esc
          </kbd>
        </div>

        <div ref={listRef} className="max-h-[60vh] overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-gray-400">No commands match</div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.Icon;
              const isActive = idx === active;
              return (
                <button
                  key={cmd.id}
                  data-cmd-idx={idx}
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => !cmd.disabled && cmd.run()}
                  disabled={cmd.disabled}
                  className={`w-full flex items-center gap-2.5 px-3 h-9 text-left text-[13px] transition-colors ${
                    cmd.disabled
                      ? 'opacity-40 cursor-not-allowed'
                      : isActive
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                  }`}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="flex-1 truncate">{cmd.label}</span>
                  {cmd.hint && (
                    <span className="shrink-0 text-[10px] font-mono text-gray-400">{cmd.hint}</span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-3 h-8 border-t border-gray-200 dark:border-gray-800 text-[10px] text-gray-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <ChevronRight size={10} className="rotate-90" /> navigate
            </span>
            <span>⏎ execute</span>
            <span>esc close</span>
          </div>
          <span>{filtered.length} command{filtered.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    </div>
  );
};
