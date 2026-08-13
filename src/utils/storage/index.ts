import type { RecentDoc, ThemeMode, IndentMode } from '../../types/json';

const STORAGE_KEYS = {
  CURRENT_DOC: 'jsonlens_current_doc',
  RECENT_DOCS: 'jsonlens_recent_docs',
  SETTINGS: 'jsonlens_settings',
};

export const DEFAULT_JSON = `{
  "product": "JSON Lens",
  "version": "1.0.0",
  "environment": "production",
  "features": {
    "syntaxHighlighting": true,
    "treeInspection": true,
    "jsonPathSearch": true,
    "exportOptions": ["formatted", "minified", "raw"]
  },
  "stats": {
    "usersActive": 14200,
    "rating": 4.9,
    "beta": false
  },
  "tags": ["developer-tools", "json", "utility", "vscode-feel"],
  "owner": {
    "name": "Alex",
    "role": "Lead Architect",
    "email": "alex@dev.internal"
  }
}`;

export interface AppSettings {
  theme: ThemeMode;
  indent: IndentMode;
  filename: string;
}

export const loadSettings = (): AppSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback gracefully
  }
  return { theme: 'dark', indent: '2', filename: 'untitled.json' };
};

export const saveSettings = (settings: AppSettings): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {}
};

export const loadCurrentDoc = (): { raw: string; filename: string } => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_DOC);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.raw === 'string') {
        return { raw: parsed.raw, filename: parsed.filename ?? 'untitled.json' };
      }
    }
  } catch {}
  return { raw: DEFAULT_JSON, filename: 'untitled.json' };
};

export const saveCurrentDoc = (raw: string, filename: string): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.CURRENT_DOC, JSON.stringify({ raw, filename }));
  } catch {}
};

export const loadRecentDocs = (): RecentDoc[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECENT_DOCS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
};

export const saveRecentDocs = (docs: RecentDoc[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.RECENT_DOCS, JSON.stringify(docs.slice(0, 10)));
  } catch {}
};
