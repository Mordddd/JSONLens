import { useEffect, useRef } from 'react';
import {
  ChevronRight,
  Braces,
  Brackets,
  Quote,
  Hash,
  ToggleLeft,
  CircleSlash,
} from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import type { TreeNode } from '../../types/json';
import type { SearchHit } from '../../utils/json/parser';
import { useJsonStore } from '../../store/jsonStore';

type IconCmp = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>;

const TYPE_ICON: Record<TreeNode['type'], { icon: IconCmp; color: string }> = {
  object: { icon: Braces, color: 'text-sky-500' },
  array: { icon: Brackets, color: 'text-amber-500' },
  string: { icon: Quote, color: 'text-amber-600 dark:text-amber-400' },
  number: { icon: Hash, color: 'text-blue-600 dark:text-blue-400' },
  boolean: { icon: ToggleLeft, color: 'text-purple-600 dark:text-purple-400' },
  null: { icon: CircleSlash, color: 'text-gray-400' },
};

const renderValuePreview = (node: TreeNode) => {
  switch (node.type) {
    case 'string':
      return (
        <span className="text-amber-600 dark:text-amber-400 truncate">
          &quot;{String(node.value)}&quot;
        </span>
      );
    case 'number':
      return <span className="text-blue-600 dark:text-blue-400">{String(node.value)}</span>;
    case 'boolean':
      return <span className="text-purple-600 dark:text-purple-400">{String(node.value)}</span>;
    case 'null':
      return <span className="text-gray-400 italic">null</span>;
    case 'object':
      return <span className="text-gray-500">{`{ ${node.childCount ?? 0} }`}</span>;
    case 'array':
      return <span className="text-gray-500">{`[ ${node.childCount ?? 0} ]`}</span>;
  }
};

export interface TreeNodeItemProps {
  node: TreeNode;
  depth: number;
  expandedIds: Set<string>;
  selectedNode: TreeNode | null;
  searchHits: SearchHit[];
}

export const TreeNodeItem = ({ node, depth, expandedIds, selectedNode, searchHits }: TreeNodeItemProps) => {
  const selectNode = useJsonStore((s) => s.selectNode);
  const toggleExpandNode = useJsonStore((s) => s.toggleExpandNode);
  const searchIndex = useJsonStore((s) => s.searchIndex);

  const hasChildren = (node.children?.length ?? 0) > 0;
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedNode?.id === node.id;
  const isHit = searchHits.some((h) => h.nodeId === node.id);
  const isCurrentHit =
    isHit && searchIndex >= 0 && searchHits[searchIndex]?.nodeId === node.id;

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isCurrentHit && ref.current) {
      ref.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [isCurrentHit]);

  const { icon: Icon, color } = TYPE_ICON[node.type];

  const handleRowClick = () => {
    selectNode(node);
    if (hasChildren && !isExpanded) toggleExpandNode(node.id);
  };

  const handleCaretClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasChildren) toggleExpandNode(node.id);
  };

  // Compact 24px row, mono for key + value
  const rowClasses = [
    'group flex items-center gap-1.5 h-6 px-1.5 text-[13px] cursor-pointer select-none',
    'hover:bg-gray-100 dark:hover:bg-gray-800/50',
    isSelected ? 'bg-primary/15 dark:bg-primary/20 ring-1 ring-primary/40' : '',
    isHit && !isCurrentHit ? 'bg-yellow-200/30 dark:bg-yellow-500/10' : '',
    isCurrentHit ? 'bg-yellow-200/60 dark:bg-yellow-500/20 ring-1 ring-yellow-500/40' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div>
      <div
        ref={ref}
        className={rowClasses}
        style={{ paddingLeft: `${6 + depth * 12}px` }}
        onClick={handleRowClick}
        title={node.path}
        data-node-id={node.id}
      >
        {/* Indent guides (1px vertical lines at depth-1) */}
        {depth > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              left: `${6 + depth * 12 - 6}px`,
              top: 0,
              bottom: 0,
              borderLeft: '1px solid rgb(209 213 219 / 1)',
            }}
          />
        )}

        {/* Caret */}
        <button
          type="button"
          onClick={handleCaretClick}
          tabIndex={hasChildren ? 0 : -1}
          aria-hidden={!hasChildren}
          className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 ${
            hasChildren ? '' : 'invisible'
          }`}
        >
          <ChevronRight
            size={12}
            className={`transition-transform duration-100 ${isExpanded ? 'rotate-90' : ''}`}
          />
        </button>

        {/* Type icon */}
        <Icon size={12} className={`shrink-0 ${color}`} />

        {/* Key + value */}
        <span className="font-mono text-[13px] text-gray-800 dark:text-gray-200 truncate">
          {String(node.key)}
        </span>
        <span className="text-gray-400 dark:text-gray-600">:</span>
        <span className="font-mono text-[13px] truncate">{renderValuePreview(node)}</span>

        {/* Child-count badge */}
        {hasChildren && (
          <span className="ml-auto shrink-0 pl-2 text-[10px] text-gray-400 dark:text-gray-500">
            {node.type === 'array'
              ? `${node.childCount} items`
              : `${node.childCount} ${node.childCount === 1 ? 'prop' : 'props'}`}
          </span>
        )}
      </div>

      {/* Recurse children */}
      {hasChildren && isExpanded && (
        <div role="group">
          {node.children!.map((child) => (
            <TreeNodeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              expandedIds={expandedIds}
              selectedNode={selectedNode}
              searchHits={searchHits}
            />
          ))}
        </div>
      )}
    </div>
  );
};
