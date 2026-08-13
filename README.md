# JSON Lens

A polished browser-based JSON workspace for developers — format, validate, inspect, search, edit, and export JSON.

![React](https://img.shields.io/badge/React-19-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6) ![Vite](https://img.shields.io/badge/Vite-8-646CFF) ![Tailwind](https://img.shields.io/badge/Tailwind-4-38BDF8)

## ✨ Features

- **Real code editor** — CodeMirror 6 with syntax highlighting, line numbers, active line highlight, and error-line markers
- **Format / Minify** — 2-space, 4-space, tabs, or minified with one click
- **Live validation** — clear error messages with line + column
- **Tree explorer** — recursive structured view with object/array/primitive icons
- **JSON Path** — every selected node shows its path (`$.user.name`), one-click copy
- **Inspector** — edit string/number/boolean values directly
- **Global search** — live match across keys and values, with next/previous navigation
- **Command palette** — `Ctrl/Cmd+K` to access all actions (Raycast-style)
- **Sample JSON** — User Profile, API Response, Products Catalog, Nested Configuration
- **File import/export** — paste, load `.json`, download formatted/minified
- **Keyboard shortcuts** — `Ctrl+S`, `Ctrl+F`, `Ctrl+Z/Y`, `Ctrl+Shift+F/M`, `Ctrl+K`
- **Dark / Light mode** — themed to feel like a real dev tool
- **Persistence** — current doc, filename, theme, indent, recent docs in LocalStorage

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:5173

### Production build

```bash
npm run build
npm run preview
```

## 🧱 Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | React 19 + Vite 8 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 (class-based dark/light) |
| Editor | CodeMirror 6 (`@codemirror/lang-json`, `theme-one-dark`) |
| State | Zustand |
| Icons | lucide-react |
| Persistence | LocalStorage |

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + K` | Open command palette |
| `Ctrl/Cmd + F` | Focus search |
| `Ctrl/Cmd + S` | Save (no-op for now, persists on every edit) |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `Ctrl/Cmd + Shift + F` | Format JSON |
| `Ctrl/Cmd + Shift + M` | Minify JSON |

## 📁 Project Structure

```
src/
├── components/
│   ├── editor/       # CodeMirror 6 raw editor
│   ├── tree/         # Recursive tree view + search
│   ├── inspector/    # Selected-node inspector
│   ├── toolbar/      # TopBar + StatusBar
│   ├── dialogs/      # Command palette + Export modal
│   └── ui/           # Toast store + viewport
├── store/            # Zustand store (jsonStore)
├── types/            # JsonValue, TreeNode, JsonStats
└── utils/
    ├── json/         # Pure parsing, tree building, stats, search
    └── storage/      # LocalStorage wrappers
```

## 📄 License

MIT
