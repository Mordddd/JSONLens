import { create } from 'zustand';
import type {
  JsonValue,
  JsonError,
  JsonStats,
  TreeNode,
  ThemeMode,
  IndentMode,
  RecentDoc,
} from '../types/json';
import {
  parseJson,
  formatJson,
  minifyJson,
  buildTree,
  computeStats,
  searchTree,
  setAtPath,
  parsePathSegments,
  type SearchHit,
} from '../utils/json/parser';
import {
  loadCurrentDoc,
  saveCurrentDoc,
  loadSettings,
  saveSettings,
  loadRecentDocs,
  saveRecentDocs,
} from '../utils/storage';
import { useToastStore } from '../components/ui/Toast';

interface JsonStore {
  raw: string;
  filename: string;
  parsed: JsonValue | null;
  isValid: boolean;
  error: JsonError | null;
  stats: JsonStats | null;
  treeRoot: TreeNode | null;
  selectedNode: TreeNode | null;
  expandedNodeIds: Set<string>;
  searchQuery: string;
  searchHits: SearchHit[];
  searchIndex: number;
  theme: ThemeMode;
  indent: IndentMode;
  recentDocs: RecentDoc[];
  history: string[];
  historyIdx: number;

  // Actions
  setRaw: (raw: string, pushHistory?: boolean) => void;
  setFilename: (filename: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setIndent: (indent: IndentMode) => void;
  format: () => void;
  minify: () => void;
  loadSample: (sampleRaw: string, sampleName: string) => void;
  loadFile: (raw: string, filename: string) => void;
  selectNode: (node: TreeNode | null) => void;
  selectNodeByPath: (path: string) => void;
  toggleExpandNode: (nodeId: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  setSearchQuery: (query: string) => void;
  nextSearchHit: () => void;
  prevSearchHit: () => void;
  updateValueAtPath: (path: string, newValue: JsonValue) => void;
  deleteNodeAtPath: (path: string) => void;
  duplicateNodeAtPath: (path: string) => void;
  addPropertyToObject: (path: string, key: string, value: JsonValue) => void;
  addItemToArray: (path: string, value: JsonValue) => void;
  undo: () => void;
  redo: () => void;
}

const initialSettings = loadSettings();
const initialDoc = loadCurrentDoc();

const parseStateFromRaw = (raw: string) => {
  const { value, error } = parseJson(raw);
  const isValid = value !== null || raw.trim() === '';
  const treeRoot = value !== null ? buildTree(value) : null;
  const stats = value !== null ? computeStats(value) : null;
  return { parsed: value, isValid, error, treeRoot, stats };
};

export const useJsonStore = create<JsonStore>((set, get) => {
  const initialParsed = parseStateFromRaw(initialDoc.raw);
  const allIds = new Set<string>();
  if (initialParsed.treeRoot) {
    const collect = (n: TreeNode) => {
      allIds.add(n.id);
      n.children?.forEach(collect);
    };
    collect(initialParsed.treeRoot);
  }

  return {
    raw: initialDoc.raw,
    filename: initialDoc.filename,
    ...initialParsed,
    selectedNode: null,
    expandedNodeIds: allIds,
    searchQuery: '',
    searchHits: [],
    searchIndex: -1,
    theme: initialSettings.theme,
    indent: initialSettings.indent,
    recentDocs: loadRecentDocs(),
    history: [initialDoc.raw],
    historyIdx: 0,

    setRaw: (raw: string, pushHistory = true) => {
      const parsedState = parseStateFromRaw(raw);
      const { filename, history, historyIdx } = get();

      saveCurrentDoc(raw, filename);

      let newHistory = history;
      let newIdx = historyIdx;
      if (pushHistory && history[historyIdx] !== raw) {
        newHistory = [...history.slice(0, historyIdx + 1), raw].slice(-50);
        newIdx = newHistory.length - 1;
      }

      // Recompute search hits if active
      let hits = get().searchHits;
      let hitIdx = get().searchIndex;
      if (get().searchQuery && parsedState.treeRoot) {
        hits = searchTree(parsedState.treeRoot, get().searchQuery);
        hitIdx = hits.length > 0 ? 0 : -1;
      }

      set({
        raw,
        ...parsedState,
        history: newHistory,
        historyIdx: newIdx,
        searchHits: hits,
        searchIndex: hitIdx,
      });
    },

    setFilename: (filename: string) => {
      saveCurrentDoc(get().raw, filename);
      const recent = [{ id: filename, name: filename, updatedAt: Date.now() }, ...get().recentDocs.filter(d => d.name !== filename)].slice(0, 10);
      saveRecentDocs(recent);
      set({ filename, recentDocs: recent });
    },

    setTheme: (theme: ThemeMode) => {
      const settings = { theme, indent: get().indent, filename: get().filename };
      saveSettings(settings);
      set({ theme });
    },

    setIndent: (indent: IndentMode) => {
      const settings = { theme: get().theme, indent, filename: get().filename };
      saveSettings(settings);
      set({ indent });
    },

    format: () => {
      try {
        const formatted = formatJson(get().raw, get().indent);
        if (formatted !== get().raw) {
          get().setRaw(formatted);
          useToastStore.getState().push('Formatted', 'success');
        }
      } catch (e) {
        useToastStore.getState().push('Cannot format invalid JSON', 'error');
      }
    },

    minify: () => {
      try {
        const minified = minifyJson(get().raw);
        if (minified !== get().raw) {
          get().setRaw(minified);
          useToastStore.getState().push('Minified', 'success');
        }
      } catch {
        useToastStore.getState().push('Cannot minify invalid JSON', 'error');
      }
    },

    loadSample: (sampleRaw: string, sampleName: string) => {
      const filename = `${sampleName.toLowerCase().replace(/\s+/g, '-')}.json`;
      get().setFilename(filename);
      get().setRaw(sampleRaw);
      get().expandAll();
    },

    loadFile: (raw: string, filename: string) => {
      get().setFilename(filename);
      get().setRaw(raw);
      get().expandAll();
    },

    selectNode: (node: TreeNode | null) => {
      set({ selectedNode: node });
    },

    selectNodeByPath: (path: string) => {
      const { treeRoot } = get();
      if (!treeRoot) return;
      let found: TreeNode | null = null;
      const walk = (n: TreeNode) => {
        if (n.path === path) found = n;
        n.children?.forEach(walk);
      };
      walk(treeRoot);
      set({ selectedNode: found });
    },

    toggleExpandNode: (nodeId: string) => {
      const next = new Set(get().expandedNodeIds);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      set({ expandedNodeIds: next });
    },

    expandAll: () => {
      const { treeRoot } = get();
      if (!treeRoot) return;
      const all = new Set<string>();
      const collect = (n: TreeNode) => {
        all.add(n.id);
        n.children?.forEach(collect);
      };
      collect(treeRoot);
      set({ expandedNodeIds: all });
    },

    collapseAll: () => {
      set({ expandedNodeIds: new Set() });
    },

    setSearchQuery: (query: string) => {
      const { treeRoot } = get();
      if (!query.trim() || !treeRoot) {
        set({ searchQuery: query, searchHits: [], searchIndex: -1 });
        return;
      }
      const hits = searchTree(treeRoot, query);
      const selected = hits.length > 0 ? hits[0] : null;
      set({ searchQuery: query, searchHits: hits, searchIndex: hits.length > 0 ? 0 : -1 });
      if (selected) get().selectNodeByPath(selected.path);
    },

    nextSearchHit: () => {
      const { searchHits, searchIndex } = get();
      if (searchHits.length === 0) return;
      const nextIdx = (searchIndex + 1) % searchHits.length;
      set({ searchIndex: nextIdx });
      get().selectNodeByPath(searchHits[nextIdx].path);
    },

    prevSearchHit: () => {
      const { searchHits, searchIndex } = get();
      if (searchHits.length === 0) return;
      const prevIdx = (searchIndex - 1 + searchHits.length) % searchHits.length;
      set({ searchIndex: prevIdx });
      get().selectNodeByPath(searchHits[prevIdx].path);
    },

    updateValueAtPath: (path: string, newValue: JsonValue) => {
      const { parsed, indent } = get();
      if (parsed === null) return;
      const segments = parsePathSegments(path);
      const nextParsed = setAtPath(parsed, segments, newValue);
      const formatted = JSON.stringify(nextParsed, null, indent === 'tab' ? '\t' : Number(indent));
      get().setRaw(formatted);
      get().selectNodeByPath(path);
    },

    deleteNodeAtPath: (path: string) => {
      const { parsed, indent } = get();
      if (parsed === null || path === '$') return;
      const segments = parsePathSegments(path);
      const parentSegs = segments.slice(0, -1);
      const lastKey = segments[segments.length - 1];

      // Navigate to parent and delete key/idx
      const copy = JSON.parse(JSON.stringify(parsed));
      let curr = copy;
      for (let i = 0; i < parentSegs.length; i++) {
        curr = curr[parentSegs[i]];
      }
      if (Array.isArray(curr)) {
        curr.splice(lastKey as number, 1);
      } else if (curr && typeof curr === 'object') {
        delete curr[lastKey];
      }
      const formatted = JSON.stringify(copy, null, indent === 'tab' ? '\t' : Number(indent));
      get().setRaw(formatted);
      set({ selectedNode: null });
    },

    duplicateNodeAtPath: (path: string) => {
      const { parsed, indent } = get();
      if (parsed === null || path === '$') return;
      const segments = parsePathSegments(path);
      const parentSegs = segments.slice(0, -1);
      const lastKey = segments[segments.length - 1];

      const copy = JSON.parse(JSON.stringify(parsed));
      let curr = copy;
      for (let i = 0; i < parentSegs.length; i++) {
        curr = curr[parentSegs[i]];
      }
      if (Array.isArray(curr)) {
        const item = curr[lastKey as number];
        curr.splice((lastKey as number) + 1, 0, JSON.parse(JSON.stringify(item)));
      } else if (curr && typeof curr === 'object') {
        const newKey = `${lastKey}_copy`;
        curr[newKey] = JSON.parse(JSON.stringify(curr[lastKey as string]));
      }
      const formatted = JSON.stringify(copy, null, indent === 'tab' ? '\t' : Number(indent));
      get().setRaw(formatted);
    },

    addPropertyToObject: (path: string, key: string, value: JsonValue) => {
      const { parsed, indent } = get();
      if (parsed === null) return;
      const segments = parsePathSegments(path);
      const copy = JSON.parse(JSON.stringify(parsed));
      let curr = copy;
      for (let i = 0; i < segments.length; i++) {
        curr = curr[segments[i]];
      }
      if (curr && typeof curr === 'object' && !Array.isArray(curr)) {
        curr[key] = value;
      }
      const formatted = JSON.stringify(copy, null, indent === 'tab' ? '\t' : Number(indent));
      get().setRaw(formatted);
    },

    addItemToArray: (path: string, value: JsonValue) => {
      const { parsed, indent } = get();
      if (parsed === null) return;
      const segments = parsePathSegments(path);
      const copy = JSON.parse(JSON.stringify(parsed));
      let curr = copy;
      for (let i = 0; i < segments.length; i++) {
        curr = curr[segments[i]];
      }
      if (Array.isArray(curr)) {
        curr.push(value);
      }
      const formatted = JSON.stringify(copy, null, indent === 'tab' ? '\t' : Number(indent));
      get().setRaw(formatted);
    },

    undo: () => {
      const { history, historyIdx } = get();
      if (historyIdx > 0) {
        const nextIdx = historyIdx - 1;
        const prevRaw = history[nextIdx];
        set({ historyIdx: nextIdx });
        get().setRaw(prevRaw, false);
      }
    },

    redo: () => {
      const { history, historyIdx } = get();
      if (historyIdx < history.length - 1) {
        const nextIdx = historyIdx + 1;
        const nextRaw = history[nextIdx];
        set({ historyIdx: nextIdx });
        get().setRaw(nextRaw, false);
      }
    },
  };
});
