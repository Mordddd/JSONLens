# CONTRACT — JSON Lens Subagent Integration

## Architecture Overview
JSON Lens is a 3-panel developer workspace for inspecting, formatting, searching, editing, and exporting JSON.

### State Store: `src/store/jsonStore.ts`
All subagents MUST use `useJsonStore`:
- `raw`: string (source code)
- `parsed`: JsonValue | null
- `isValid`: boolean
- `error`: JsonError | null
- `stats`: JsonStats | null
- `treeRoot`: TreeNode | null
- `selectedNode`: TreeNode | null
- `expandedNodeIds`: Set<string>
- `searchQuery`: string
- `searchHits`: SearchHit[]
- `theme`: 'dark' | 'light'
- `indent`: '2' | '4' | 'tab'

## Subagent Responsibilities

### Subagent 1: Editor & Toolbar
Files to build:
- `src/components/toolbar/TopBar.tsx`
  - Logo "JSON Lens", editable filename `filename.json`, Format, Minify, Validate, Copy, Download, Theme Toggle, Command Palette trigger (Ctrl+K)
- `src/components/editor/CodeMirrorEditor.tsx`
  - CodeMirror 6 with `@codemirror/lang-json` & `@codemirror/theme-one-dark` (or light)
  - Syntax highlighting, line numbers, active line highlight, error line decoration
  - Cursor position change → emit `Ln X, Col Y`
- `src/components/toolbar/StatusBar.tsx`
  - Status indicator (✓ Valid / ✕ Invalid + error location)
  - Stats (properties count, size in KB, depth)
  - Cursor position (Ln/Col)

### Subagent 2: Tree Explorer & Search
Files to build:
- `src/components/tree/TreeView.tsx`
  - Renders `treeRoot` recursively
  - Search bar input (Ctrl+F) with match count (`X matches`) + Next/Prev arrows
  - Tree node icons (Object = `{ }`, Array = `[ ]`, String = `" "`, Number = `#`, Bool = `check`, Null = `null`)
  - Expand/Collapse single, Expand All, Collapse All buttons
  - Selected node highlight (focus ring + primary background)
  - Context menu on right click / action menu: Copy Value, Copy Path, Copy JSON, Delete, Duplicate
- `src/components/tree/TreeNodeItem.tsx`
  - Individual node renderer with indent guides

### Subagent 3: Inspector, Dialogs & Command Palette
Files to build:
- `src/components/inspector/InspectorPanel.tsx`
  - Key, Type indicator, Value editor (interactive: input for string/number, toggle for boolean, null button)
  - Path display (`$.user.name`) with "Copy Path" + feedback toast
  - Properties count (for objects) / Length (for arrays)
  - Context actions: Add property (object), Add item (array), Delete
- `src/components/dialogs/CommandPalette.tsx`
  - `Ctrl+K` modal command launcher (Format, Minify, Validate, Load Example, Toggle Theme, Expand/Collapse All)
- `src/components/dialogs/ExportModal.tsx` / File Import button
  - Sample loader, file upload (`.json`), download formatted/minified

## Code Guidelines
- React 19, TypeScript strict
- Tailwind CSS v4 (`dark:` and `light:` variants via `theme` class)
- Icons from `lucide-react`
- UI density: compact, precise (h-7/h-8 inputs, text-xs/13px code font, subtle borders)
