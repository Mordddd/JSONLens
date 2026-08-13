import { useEffect, useState } from 'react';
import { useJsonStore } from './store/jsonStore';
import { StatusBar } from './components/toolbar/StatusBar';
import { CodeMirrorEditor } from './components/editor/CodeMirrorEditor';
import { TreeView } from './components/tree/TreeView';
import { InspectorPanel } from './components/inspector/InspectorPanel';
import { ExportModal } from './components/dialogs/ExportModal';
import { ToastViewport } from './components/ui/ToastViewport';
import { SAMPLES } from './utils/json/samples';
import { Braces, FileUp, ChevronDown, X, PanelLeft, PanelRight, Download } from 'lucide-react';

function App() {
  const theme = useJsonStore((s) => s.theme);
  const setRaw = useJsonStore((s) => s.setRaw);
  const filename = useJsonStore((s) => s.filename);
  const setFilename = useJsonStore((s) => s.setFilename);
  const [exportOpen, setExportOpen] = useState(false);
  const [cursor, setCursor] = useState<{ line: number; col: number } | null>(null);
  const [sampleMenuOpen, setSampleMenuOpen] = useState(false);
  const [treeOpen, setTreeOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  // Apply theme class to document root
  useEffect(() => {
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
  }, [theme]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.json') && file.type !== 'application/json') {
      alert('Please select a .json file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setRaw(text, false);
      setFilename(file.name);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadSample = (sampleName: string) => {
    const sample = SAMPLES.find((s) => s.name === sampleName);
    if (!sample) return;
    setRaw(sample.raw, false);
    setFilename(sample.name.toLowerCase().replace(/\s+/g, '-') + '.json');
    setSampleMenuOpen(false);
  };

  return (
    <div className="flex h-screen flex-col bg-white text-gray-900 dark:bg-slate-950 dark:text-gray-100 overflow-hidden">
      <header className="flex h-11 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-[#0b1220]">
        <button
          onClick={() => setTreeOpen(true)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 sm:hidden"
          aria-label="Open explorer"
        >
          <PanelLeft size={14} />
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-500/10 text-blue-500">
            <Braces size={14} />
          </div>
          <span className="hidden text-[13px] font-semibold tracking-tight sm:inline">JSON Lens</span>
        </div>
        <div className="mx-auto flex h-7 w-40 items-center rounded-md border border-gray-200 bg-gray-50 px-2 dark:border-gray-800 dark:bg-gray-900 sm:w-72">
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
        <div className="flex items-center gap-1">
          <input
            id="file-import"
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <label
            htmlFor="file-import"
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <FileUp size={13} className="hidden sm:block" />
            <span className="hidden sm:inline">Import</span>
          </label>
          <div className="relative">
            <button
              onClick={() => setSampleMenuOpen((v) => !v)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <span className="hidden sm:inline">Examples</span>
              <span className="sm:hidden">Ex</span>
              <ChevronDown size={11} className="opacity-60" />
            </button>
            {sampleMenuOpen && (
              <div className="absolute right-0 top-9 z-30 w-48 rounded-md border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-gray-900">
                {SAMPLES.map((s) => (
                  <button
                    key={s.name}
                    onClick={() => handleLoadSample(s.name)}
                    className="flex w-full items-center px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => setExportOpen(true)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-blue-500 px-3 text-xs font-medium text-white hover:bg-blue-600"
          >
            <Download size={13} className="sm:hidden" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={() => setInspectorOpen(true)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 sm:hidden"
            aria-label="Open inspector"
          >
            <PanelRight size={14} />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden w-60 shrink-0 overflow-y-auto border-r border-gray-200 bg-gray-50/50 dark:border-gray-800 dark:bg-slate-900/50 sm:block">
          <TreeView />
        </aside>

        <main className="flex flex-1 overflow-hidden min-w-0">
          <CodeMirrorEditor onCursorChange={setCursor} />
        </main>

        <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-gray-200 bg-white dark:border-gray-800 dark:bg-slate-900 sm:block">
          <InspectorPanel />
        </aside>
      </div>

      {/* Mobile: Tree drawer (left slide-in) */}
      {treeOpen && (
        <div className="fixed inset-0 z-50 flex sm:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setTreeOpen(false)} />
          <div className="relative flex h-full w-72 animate-slide-in-left bg-white shadow-2xl dark:bg-slate-900">
            <button
              onClick={() => setTreeOpen(false)}
              className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Close explorer"
            >
              <X size={14} />
            </button>
            <TreeView />
          </div>
        </div>
      )}

      {/* Mobile: Inspector drawer (right slide-in) */}
      {inspectorOpen && (
        <div className="fixed inset-0 z-50 flex justify-end sm:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setInspectorOpen(false)} />
          <div className="relative flex h-full w-80 animate-slide-in-right bg-white shadow-2xl dark:bg-slate-900">
            <button
              onClick={() => setInspectorOpen(false)}
              className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
              aria-label="Close inspector"
            >
              <X size={14} />
            </button>
            <InspectorPanel />
          </div>
        </div>
      )}

      <StatusBar cursor={cursor} />

      {exportOpen && <ExportModal onClose={() => setExportOpen(false)} />}
      <ToastViewport />
    </div>
  );
}

export default App;
