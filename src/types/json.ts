export type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];

export type ValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonError {
  message: string;
  line?: number;
  column?: number;
}

export interface JsonStats {
  properties: number;
  arrays: number;
  objects: number;
  primitives: number;
  sizeBytes: number;
  maxDepth: number;
}

export interface TreeNode {
  id: string; // unique ID
  key: string | number; // key name or array index
  path: string; // e.g. "$.user.skills[0]"
  value: JsonValue;
  type: ValueType;
  children?: TreeNode[];
  childCount?: number;
}

export interface RecentDoc {
  id: string;
  name: string;
  updatedAt: number;
}

export type ThemeMode = 'dark' | 'light';
export type IndentMode = '2' | '4' | 'tab';
