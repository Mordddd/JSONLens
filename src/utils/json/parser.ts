import type {
  JsonValue,
  JsonObject,
  JsonArray,
  ValueType,
  JsonError,
  JsonStats,
  TreeNode,
} from '../../types/json';

/** Detect value type correctly (numeric string vs number) */
export const getValueType = (v: JsonValue): ValueType => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'object') return 'object';
  if (typeof v === 'number') return 'number';
  if (typeof v === 'boolean') return 'boolean';
  return 'string';
};

/** Parse with friendly error location */
export const parseJson = (raw: string): { value: JsonValue | null; error: JsonError | null } => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: null, error: { message: 'Empty input' } };
  }
  try {
    return { value: JSON.parse(trimmed) as JsonValue, error: null };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const loc = extractErrorPosition(msg);
    return { value: null, error: { message: humanizeError(msg), line: loc.line, column: loc.column } };
  }
};

const extractErrorPosition = (msg: string): { line?: number; column?: number } => {
  // V8: "Unexpected token ... at position 42"
  const posMatch = msg.match(/position\s+(\d+)/i);
  if (posMatch) {
    return positionToLineCol(Number(posMatch[1]));
  }
  // Firefox: "JSON.parse: ... at line 4 column 12 of the JSON data"
  const lineColMatch = msg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return { line: Number(lineColMatch[1]), column: Number(lineColMatch[2]) };
  }
  return {};
};

const humanizeError = (msg: string): string => {
  // strip "JSON.parse: " prefix and trailing source location
  return msg
    .replace(/^JSON\.parse:\s*/i, '')
    .replace(/\s*at\s+.*$/i, '')
    .replace(/in\s+JSON\s+at\s+position\s+\d+/i, '')
    .replace(/of\s+the\s+JSON\s+data\s*/i, '')
    .trim();
};

export const positionToLineCol = (pos: number, source = ''): { line: number; column: number } => {
  if (!source) return { line: 1, column: pos + 1 };
  const upto = source.slice(0, pos);
  const lines = upto.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
};

/** Format JSON with chosen indentation */
export const formatJson = (raw: string, indent: '2' | '4' | 'tab'): string => {
  const parsed = parseJson(raw);
  if (parsed.value === null) throw new Error(parsed.error?.message ?? 'Invalid JSON');
  const indenter = indent === 'tab' ? '\t' : indent === '4' ? '    ' : '  ';
  return JSON.stringify(parsed.value, null, indenter);
};

/** Minify JSON */
export const minifyJson = (raw: string): string => {
  const parsed = parseJson(raw);
  if (parsed.value === null) throw new Error(parsed.error?.message ?? 'Invalid JSON');
  return JSON.stringify(parsed.value);
};

/** Build JSON Path string */
export const buildPath = (segments: (string | number)[]): string => {
  if (segments.length === 0) return '$';
  return segments.reduce<string>((acc, s) => {
    if (typeof s === 'number') return `${acc}[${s}]`;
    return /^[a-zA-Z_$][\w$]*$/.test(s) ? `${acc}.${s}` : `${acc}["${s.replace(/"/g, '\\"')}"]`;
  }, '$');
};

/** Build tree nodes recursively with unique IDs */
export const buildTree = (value: JsonValue, segments: (string | number)[] = [], counter = { i: 0 }): TreeNode => {
  const type = getValueType(value);
  const id = `n${counter.i++}`;
  const path = buildPath(segments);
  const key = segments[segments.length - 1] ?? '$';

  if (type === 'object') {
    const obj = value as JsonObject;
    const children = Object.entries(obj).map(([k, v]) =>
      buildTree(v, [...segments, k], counter)
    );
    return { id, key, path, value, type, children, childCount: children.length };
  }
  if (type === 'array') {
    const arr = value as JsonArray;
    const children = arr.map((v, i) => buildTree(v, [...segments, i], counter));
    return { id, key, path, value, type, children, childCount: children.length };
  }
  return { id, key, path, value, type };
};

/** Compute statistics */
export const computeStats = (value: JsonValue): JsonStats => {
  let properties = 0;
  let arrays = 0;
  let objects = 0;
  let primitives = 0;
  let maxDepth = 0;

  const walk = (v: JsonValue, depth: number): void => {
    const t = getValueType(v);
    if (depth > maxDepth) maxDepth = depth;
    if (t === 'object') {
      objects++;
      const entries = Object.entries(v as JsonObject);
      properties += entries.length;
      entries.forEach(([, child]) => walk(child, depth + 1));
    } else if (t === 'array') {
      arrays++;
      (v as JsonArray).forEach((child) => walk(child, depth + 1));
    } else {
      primitives++;
    }
  };

  walk(value, 1);
  const json = JSON.stringify(value);
  // byte size (UTF-8 approximation via Blob)
  const sizeBytes = new Blob([json]).size;

  return { properties, arrays, objects, primitives, sizeBytes, maxDepth };
};

/** Search all matches across tree (keys + values) */
export interface SearchHit {
  nodeId: string;
  path: string;
  matchedField: 'key' | 'value';
  preview: string;
}
export const searchTree = (root: TreeNode, query: string): SearchHit[] => {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  const hits: SearchHit[] = [];

  const walk = (n: TreeNode): void => {
    if (typeof n.key === 'string' && n.key.toLowerCase().includes(q)) {
      hits.push({ nodeId: n.id, path: n.path, matchedField: 'key', preview: String(n.key) });
    }
    const valueStr = n.type === 'object' || n.type === 'array'
      ? `${n.type}(${n.childCount ?? 0})`
      : String(n.value);
    if (valueStr.toLowerCase().includes(q)) {
      hits.push({ nodeId: n.id, path: n.path, matchedField: 'value', preview: valueStr.slice(0, 80) });
    }
    n.children?.forEach(walk);
  };

  walk(root);
  return hits;
};

/** Set a value at a specific path, returning new JSON value */
export const setAtPath = (root: JsonValue, segments: (string | number)[], newValue: JsonValue): JsonValue => {
  if (segments.length === 0) return newValue;
  return setRecursive(root, segments, newValue, 0);
};

const setRecursive = (current: JsonValue, segments: (string | number)[], newValue: JsonValue, idx: number): JsonValue => {
  const key = segments[idx];
  if (idx === segments.length - 1) {
    if (Array.isArray(current)) {
      const next = [...current];
      next[key as number] = newValue;
      return next;
    }
    if (current && typeof current === 'object') {
      return { ...current, [key]: newValue };
    }
    return newValue;
  }
  if (Array.isArray(current)) {
    const next = [...current];
    next[key as number] = setRecursive(next[key as number], segments, newValue, idx + 1);
    return next;
  }
  if (current && typeof current === 'object') {
    return { ...current, [key]: setRecursive((current as JsonObject)[key as string], segments, newValue, idx + 1) };
  }
  return current;
};

export const parsePathSegments = (path: string): (string | number)[] => {
  if (path === '$' || path === '') return [];
  const segs: (string | number)[] = [];
  const re = /\.([^.\[]+)|\[(\d+)\]|\["([^"]+)"\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(path)) !== null) {
    if (m[2] !== undefined) segs.push(Number(m[2]));
    else if (m[3] !== undefined) segs.push(m[3]);
    else if (m[1] !== undefined) segs.push(m[1]);
  }
  return segs;
};
