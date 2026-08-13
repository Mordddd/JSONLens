import { useCallback, useEffect, useRef } from 'react';
import {
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUp,
  ChevronsDown,
  Maximize2,
} from 'lucide-react';
import { useJsonStore } from '../../store/jsonStore';
import { TreeNodeItem } from './TreeNodeItem';

export const TreeView = () => {
  const treeRoot = useJsonStore((s) => s.treeRoot);
  const searchQuery = useJsonStore((s) => s.searchQuery);
  const setSearchQuery = useJsonStore((s) => s.setSearchQuery);
  const searchHits = useJsonStore((s) => s.searchHits);
  const nextSearchHit = useJsonStore((s) => s.nextSearchHit);
  const prevSearchHit = useJsonStore((s) => s.prevSearchHit);
  const expandedNodeIds = useJsonStore((s) => s.expandedNodeIds);
  const expandAll = useJsonStore((s) => s.expandAll);
  const collapseAll = useJsonStore((s) => s.collapseAll);
  const selectedNode = useJsonStore((s) => s.selectedNode);
  const searchIndex = useJsonStore((s) => s.searchIndex);

  const searchRef = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd+F focuses the search input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const expandOnHit = useCallback(() => {
    if (!treeRoot || searchHits.length === 0) return;
    const paths = new Set(searchHits.map((h) => h.path));
    const next = new Set(expandedNodeIds);
    const expandParents = (n: typeof treeRoot): boolean => {
      if (paths.has(n.path)) return true;
      let childHit = false;
      for (const c of n.children ?? []) {
        if (expandParents(c)) {
          next.add(n.id);
          childHit = true;
        }
      }
      return childHit;
    };
    expandParents(treeRoot);
    // Shallow-clone to force a state change even if Set contents match
    useJsonStore.setState({ expandedNodeIds: new Set(next) });
  }, [treeRoot, searchHits, expandedNodeIds]);

  const hitsCount = searchHits.length;
  const searchActive = searchQuery.trim().length > 0;
  const hasNoHits = searchActive && hitsCount === 0;

  return (
    <div className="flex h-full flex-col">
      {/* Sticky header */}
      <div className="sticky top-0 z-10 border-b border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-slate-900/80 backdrop-blur">
        <div className="px-2.5 pt-2 pb-1.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="uppercase tracking-wide text-[10px] text-gray-500 dark:text-gray-400 font-medium">
              Explorer
            </span>
            {searchActive && (
              <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                {hitsCount} {hitsCount === 1 ? 'match' : 'matches'}
              </span>
            )}
          </div>

          {/* Search row */}
          <div className="flex items-center gap-1">
            <div className="relative flex-1 min-w-0">
              <Search
                size={12}
                className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search keys & values..."
                className="w-full h-7 pl-7 pr-2 text-[12px] font-mono rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-950 text-gray-800 dark:text-gray-200 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
              />
            </div>
            <button
              type="button"
              onClick={prevSearchHit}
              disabled={hasNoHits}
              title="Previous match"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronUp size={12} />
            </button>
            <button
              type="button"
              onClick={nextSearchHit}
              disabled={hasNoHits}
              title="Next match"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronDown size={12} />
            </button>
          </div>

          {/* Action buttons row */}
          <div className="mt-1.5 flex items-center gap-1">
            <button
              type="button"
              onClick={expandAll}
              title="Expand all"
              className="flex h-6 w-6 items-center justify-center rounded text-gray-500 hover:bg-gray-200/60 dark:hover:bg-gray-700/60"
            >
              <ChevronsUp size={12} />
            </button>
            <button
              type="button"
              onClick={collapseAll}
              title="Collapse all"
              className="flex h-6 w-6 items-center justify-center rounded text-gray-500 hover:bg-gray-200/60 dark:hover:bg-gray-700/60"
            >
              <ChevronsDown size={12} />
            </button>
            {searchActive && (
              <button
                type="button"
                onClick={expandOnHit}
                title="Expand to search matches"
                className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
                  searchActive
                    ? 'bg-primary/15 text-primary hover:bg-primary/25'
                    : 'text-gray-500 hover:bg-gray-200/60 dark:hover:bg-gray-700/60'
                }`}
              >
                <Maximize2 size={12} />
              </button>
            )}
            {searchActive && hitsCount > 0 && (
              <span className="ml-auto text-[10px] text-primary tabular-nums">
                {Math.min(searchIndex + 1, hitsCount)}/{hitsCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tree body */}
      <div className="flex-1 overflow-y-auto py-1">
        {!treeRoot ? (
          <div className="px-3 py-6 text-center text-[12px] text-gray-400 dark:text-gray-500">
            No JSON loaded.
          </div>
        ) : (
          <TreeNodeItem
            node={treeRoot}
            depth={0}
            expandedIds={expandedNodeIds}
            selectedNode={selectedNode}
            searchHits={searchHits}
          />
        )}
      </div>
    </div>
  );
};
