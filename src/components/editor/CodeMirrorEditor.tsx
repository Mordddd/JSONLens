import { useEffect, useRef } from 'react';
import {
  EditorState,
  Compartment,
  StateEffect,
  StateField,
  RangeSetBuilder,
} from '@codemirror/state';
import {
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  GutterMarker,
  gutter,
  keymap,
  Decoration,
  lineNumbers,
  type DecorationSet,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import {
  defaultHighlightStyle,
  syntaxHighlighting,
  indentOnInput,
  bracketMatching,
  foldGutter,
  foldKeymap,
} from '@codemirror/language';
import { searchKeymap } from '@codemirror/search';
import { json } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import { useJsonStore } from '../../store/jsonStore';

export interface CursorPos {
  line: number;
  col: number;
}

interface Props {
  onCursorChange?: (pos: CursorPos | null) => void;
}

class ErrorDot extends GutterMarker {
  toDOM() {
    const el = document.createElement('span');
    el.style.cssText =
      'color:#ef4444;font-size:10px;line-height:1;display:inline-block;';
    el.textContent = '●';
    el.title = 'JSON error';
    return el;
  }
}

const setErrorLine = StateEffect.define<number | null>();

// One source of truth for the error line
const errorLineField = StateField.define<number | null>({
  create: () => null,
  update: (v, tr) => {
    for (const e of tr.effects) if (e.is(setErrorLine)) v = e.value;
    return v;
  },
});

// Line background highlight derived from the field
const errorLineDecorations = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update: (_, tr) => {
    let line: number | null | undefined;
    for (const e of tr.effects) if (e.is(setErrorLine)) line = e.value;
    if (line === undefined) return Decoration.none;
    if (line === null || line < 1 || line > tr.state.doc.lines) return Decoration.none;
    const lineInfo = tr.state.doc.line(line);
    // Decoration.line expects a zero-length range (just the line start position)
    return Decoration.set([Decoration.line({ class: 'cm-error-line' }).range(lineInfo.from)]);
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v),
});

const errorGutter = gutter({
  class: 'cm-error-gutter',
  markers: (view) => {
    const line = view.state.field(errorLineField);
    if (line === null || line < 1 || line > view.state.doc.lines) return [];
    const from = view.state.doc.line(line).from;
    const b = new RangeSetBuilder<GutterMarker>();
    b.add(from, from, new ErrorDot());
    return b.finish();
  },
});

const lightTheme = EditorView.theme(
  {
    '&': { backgroundColor: '#ffffff', color: '#0f172a' },
    '.cm-content': { caretColor: '#0f172a' },
    '.cm-gutters': { backgroundColor: '#f8fafc', color: '#94a3b8', border: 'none' },
    '.cm-activeLine': { backgroundColor: 'rgba(59,130,246,0.06)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(59,130,246,0.08)', color: '#475569' },
    '.cm-error-line': { backgroundColor: 'rgba(239,68,68,0.08)' },
    '.cm-error-gutter': { width: '12px' },
  },
  { dark: false }
);

const oneDarkOverrides = EditorView.theme({
  '.cm-error-line': { backgroundColor: 'rgba(239,68,68,0.12)' },
  '.cm-error-gutter': { width: '12px' },
});

export const CodeMirrorEditor = ({ onCursorChange }: Props) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompartmentRef = useRef<Compartment | null>(null);
  const onCursorRef = useRef(onCursorChange);
  onCursorRef.current = onCursorChange;

  // Init editor once
  useEffect(() => {
    if (!hostRef.current) return;
    const initialTheme = useJsonStore.getState().theme;
    const themeCompartment = new Compartment();
    themeCompartmentRef.current = themeCompartment;

    const updateListener = EditorView.updateListener.of((u) => {
      if (u.docChanged) {
        useJsonStore.getState().setRaw(u.state.doc.toString(), true);
      }
      if (u.selectionSet || u.docChanged) {
        const head = u.state.selection.main.head;
        const line = u.state.doc.lineAt(head);
        onCursorRef.current?.({ line: line.number, col: head - line.from + 1 });
      }
    });

    const state = EditorState.create({
      doc: useJsonStore.getState().raw,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        foldGutter(),
        indentOnInput(),
        bracketMatching(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, ...foldKeymap]),
        json(),
        errorLineField,
        errorLineDecorations,
        errorGutter,
        themeCompartment.of(initialTheme === 'dark' ? [oneDark, oneDarkOverrides] : lightTheme),
        EditorView.lineWrapping,
        updateListener,
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    {
      const head = view.state.selection.main.head;
      const line = view.state.doc.lineAt(head);
      onCursorRef.current?.({ line: line.number, col: head - line.from + 1 });
    }
    view.dispatch({ effects: setErrorLine.of(useJsonStore.getState().error?.line ?? null) });

    return () => {
      view.destroy();
      viewRef.current = null;
      themeCompartmentRef.current = null;
    };
  }, []);

  // Sync external state → editor (raw / error / theme)
  useEffect(() => {
    const unsub = useJsonStore.subscribe((state) => {
      const view = viewRef.current;
      if (!view) return;

      const currentDoc = view.state.doc.toString();
      if (state.raw !== currentDoc) {
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: state.raw },
        });
      }
      const errorLine = view.state.field(errorLineField, false);
      if (errorLine !== (state.error?.line ?? null)) {
        view.dispatch({ effects: setErrorLine.of(state.error?.line ?? null) });
      }
      // theme is handled via the React effect below
    });
    return unsub;
  }, []);

  // Theme sync via React state (rerun on theme change)
  useEffect(() => {
    const theme = useJsonStore.getState().theme;
    themeCompartmentRef.current?.reconfigure(
      theme === 'dark' ? [oneDark, oneDarkOverrides] : lightTheme
    );
  }, [useJsonStore((s) => s.theme)]);

  return <div ref={hostRef} className="h-full w-full overflow-hidden font-mono" />;
};

export default CodeMirrorEditor;
