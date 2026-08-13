import { useState } from 'react';
import {
  Braces,
  Square,
  Hash,
  ToggleRight,
  Type,
  CircleSlash,
  Copy,
  Plus,
  Trash2,
  CopyPlus,
  ChevronDown,
} from 'lucide-react';
import { useJsonStore } from '../../store/jsonStore';
import { useToastStore } from '../ui/Toast';
import type { JsonValue, ValueType } from '../../types/json';

const TYPE_META: Record<ValueType, { Icon: typeof Braces; color: string }> = {
  object: { Icon: Braces, color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20' },
  array: { Icon: Square, color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' },
  string: { Icon: Type, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' },
  number: { Icon: Hash, color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20' },
  boolean: { Icon: ToggleRight, color: 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-900/20' },
  null: { Icon: CircleSlash, color: 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800' },
};

const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="rounded bg-gray-50 dark:bg-gray-900 p-2.5">
    <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-1.5">{label}</div>
    {children}
  </div>
);

const ToolButton = ({
  title,
  onClick,
  disabled,
  variant = 'default',
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'default' | 'danger' | 'primary';
  children?: React.ReactNode;
}) => {
  const base = 'inline-flex items-center gap-1.5 h-7 px-2 rounded text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
  const styles = {
    default: 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800',
    danger: 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20',
    primary: 'text-white bg-blue-600 hover:bg-blue-700',
  }[variant];
  return (
    <button
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${styles}`}
    >
      {children}
    </button>
  );
};

export const InspectorPanel = () => {
  const selectedNode = useJsonStore((s) => s.selectedNode);
  const updateValueAtPath = useJsonStore((s) => s.updateValueAtPath);
  const deleteNodeAtPath = useJsonStore((s) => s.deleteNodeAtPath);
  const duplicateNodeAtPath = useJsonStore((s) => s.duplicateNodeAtPath);
  const addPropertyToObject = useJsonStore((s) => s.addPropertyToObject);
  const addItemToArray = useJsonStore((s) => s.addItemToArray);
  const pushToast = useToastStore((s) => s.push);

  const [addKey, setAddKey] = useState('');
  const [addValue, setAddValue] = useState('');
  const [showAddProp, setShowAddProp] = useState(false);

  if (!selectedNode) {
    return (
      <div className="w-80 border-l border-gray-200 dark:border-gray-800 p-3 flex flex-col">
        <div className="text-[10px] uppercase tracking-wide text-gray-500 px-3 pt-3">Inspector</div>
        <div className="flex-1 flex items-center justify-center text-xs text-gray-400">
          Select a node to inspect
        </div>
      </div>
    );
  }

  const { type, value, path, key, childCount = 0 } = selectedNode;
  const meta = TYPE_META[type];
  const TypeIcon = meta.Icon;
  const isRoot = path === '$';
  const isObject = type === 'object';
  const isArray = type === 'array';

  const copyPath = async () => {
    try {
      await navigator.clipboard.writeText(path);
      pushToast('Copied path', 'success');
    } catch {
      pushToast('Failed to copy path', 'error');
    }
  };

  const renderValueEditor = () => {
    switch (type) {
      case 'string':
        return (
          <input
            type="text"
            value={(value as string) ?? ''}
            onChange={(e) => updateValueAtPath(path, e.target.value)}
            className="w-full h-7 px-2 rounded text-[13px] font-mono bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-blue-500"
          />
        );
      case 'number':
        return (
          <input
            type="number"
            value={(value as number) ?? 0}
            onChange={(e) => {
              const n = parseFloat(e.target.value);
              if (!Number.isNaN(n)) updateValueAtPath(path, n);
            }}
            className="w-full h-7 px-2 rounded text-[13px] font-mono bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-blue-500"
          />
        );
      case 'boolean': {
        const v = Boolean(value);
        return (
          <button
            onClick={() => updateValueAtPath(path, !v)}
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded text-xs border transition-colors ${
              v
                ? 'border-pink-200 dark:border-pink-800 bg-pink-50 dark:bg-pink-900/20 text-pink-700 dark:text-pink-300'
                : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400'
            }`}
            title="Toggle boolean"
          >
            <span
              className={`relative inline-block w-7 h-3.5 rounded-full transition-colors ${
                v ? 'bg-pink-500' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-transform ${
                  v ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
            <span className="font-mono">{v ? 'ON' : 'OFF'}</span>
          </button>
        );
      }
      case 'null':
        return (
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-gray-400 font-mono">—</span>
            <ToolButton title="Convert null to string" onClick={() => updateValueAtPath(path, '')}>
              <Type size={12} />
              To string
            </ToolButton>
          </div>
        );
      case 'object':
        return (
          <ToolButton
            title="Focus this object in the tree"
            onClick={() => {
              const root = document.querySelector('[data-tree-root]');
              if (root instanceof HTMLElement) {
                const target = root.querySelector(`[data-tree-node-id="${selectedNode.id}"]`);
                if (target instanceof HTMLElement) {
                  target.scrollIntoView({ block: 'center', behavior: 'smooth' });
                  target.focus();
                }
              }
            }}
          >
            <Braces size={12} />
            {'{ '}{childCount}{' } properties'}
          </ToolButton>
        );
      case 'array':
        return (
          <ToolButton
            title="Focus this array in the tree"
            onClick={() => {
              const root = document.querySelector('[data-tree-root]');
              if (root instanceof HTMLElement) {
                const target = root.querySelector(`[data-tree-node-id="${selectedNode.id}"]`);
                if (target instanceof HTMLElement) {
                  target.scrollIntoView({ block: 'center', behavior: 'smooth' });
                  target.focus();
                }
              }
            }}
          >
            <Square size={12} />
            {'[ '}{childCount}{' ] items'}
          </ToolButton>
        );
    }
  };

  const renderAddProperty = () => {
    if (!showAddProp) return null;
    const submit = () => {
      const k = addKey.trim();
      if (!k) return;
      const v: JsonValue = addValue === '' ? '' : (() => { try { return JSON.parse(addValue) as JsonValue; } catch { return addValue; } })();
      addPropertyToObject(path, k, v);
      setAddKey('');
      setAddValue('');
      setShowAddProp(false);
    };
    return (
      <div className="mt-1.5 flex flex-col gap-1.5 rounded bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 p-2">
        <input
          autoFocus
          placeholder="key"
          value={addKey}
          onChange={(e) => setAddKey(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') setShowAddProp(false); }}
          className="h-6 px-1.5 rounded text-[12px] font-mono bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-blue-500"
        />
        <input
          placeholder='value (JSON or text)'
          value={addValue}
          onChange={(e) => setAddValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') setShowAddProp(false); }}
          className="h-6 px-1.5 rounded text-[12px] font-mono bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-blue-500"
        />
        <div className="flex gap-1">
          <button onClick={submit} className="flex-1 h-6 rounded text-[11px] bg-blue-600 hover:bg-blue-700 text-white">Add</button>
          <button onClick={() => { setShowAddProp(false); setAddKey(''); setAddValue(''); }} className="h-6 px-2 rounded text-[11px] text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800">Cancel</button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-80 border-l border-gray-200 dark:border-gray-800 p-3 flex flex-col gap-2 overflow-y-auto">
      <div className="text-[10px] uppercase tracking-wide text-gray-500 px-3 pt-3 -mt-2">Inspector</div>

      <Section label="Key">
        <div className="text-[13px] font-mono text-gray-800 dark:text-gray-200">
          {typeof key === 'number' ? (
            <span className="text-gray-500">Index: {key}</span>
          ) : isRoot ? (
            <span className="text-gray-500">$ (root)</span>
          ) : (
            <span>"{key}"</span>
          )}
        </div>
      </Section>

      <Section label="Type">
        <span className={`inline-flex items-center gap-1 px-2 h-6 rounded-full text-[11px] font-medium ${meta.color}`}>
          <TypeIcon size={12} />
          {type}
        </span>
      </Section>

      <Section label="Value">
        <div className="text-[13px]">{renderValueEditor()}</div>
      </Section>

      <Section label="Path">
        <div className="flex items-center gap-1.5">
          <code className="flex-1 min-w-0 px-2 py-1 rounded text-xs font-mono bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 truncate text-gray-700 dark:text-gray-300">
            {path}
          </code>
          <button
            onClick={copyPath}
            title="Copy path"
            className="shrink-0 h-7 w-7 inline-flex items-center justify-center rounded text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800"
          >
            <Copy size={12} />
          </button>
        </div>
      </Section>

      <Section label="Actions">
        <div className="flex flex-wrap items-center gap-1">
          {isObject && !isRoot && (
            <ToolButton title="Add property" onClick={() => setShowAddProp((v) => !v)}>
              <Plus size={12} />
              Add property
              <ChevronDown size={10} className={`transition-transform ${showAddProp ? 'rotate-180' : ''}`} />
            </ToolButton>
          )}
          {isArray && (
            <ToolButton title="Add item" onClick={() => addItemToArray(path, '')}>
              <Plus size={12} />
              Add item
            </ToolButton>
          )}
          <ToolButton
            title={isRoot ? 'Cannot delete root' : 'Delete this node'}
            onClick={() => {
              if (isRoot) return;
              if (window.confirm(`Delete node at ${path}?`)) {
                deleteNodeAtPath(path);
                pushToast('Node deleted', 'success');
              }
            }}
            disabled={isRoot}
            variant="danger"
          >
            <Trash2 size={12} />
          </ToolButton>
          <ToolButton
            title="Duplicate this node"
            onClick={() => {
              duplicateNodeAtPath(path);
              pushToast('Node duplicated', 'success');
            }}
            disabled={isRoot}
          >
            <CopyPlus size={12} />
          </ToolButton>
        </div>
        {renderAddProperty()}
      </Section>
    </div>
  );
};
