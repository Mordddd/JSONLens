import { useJsonStore } from '../../store/jsonStore';
import type { CursorPos } from '../editor/CodeMirrorEditor';
import { CircleCheck, CircleX, Database, Layers, Hash } from 'lucide-react';

interface Props {
  cursor?: CursorPos | null;
}

const LABEL = 'text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400';
const VALUE = 'font-mono text-[11px] text-gray-800 dark:text-gray-200';
const SEP = 'h-3 w-px bg-gray-200 dark:bg-gray-800';

const Item = ({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) => (
  <div className="flex items-center gap-1.5">
    {icon}
    <span className={LABEL}>{label}</span>
    <span className={VALUE}>{value}</span>
  </div>
);

export const StatusBar = ({ cursor }: Props) => {
  const isValid = useJsonStore((s) => s.isValid);
  const error = useJsonStore((s) => s.error);
  const stats = useJsonStore((s) => s.stats);

  return (
    <footer className="flex h-7 shrink-0 items-center justify-between border-t border-gray-200 bg-gray-50 px-3 dark:border-gray-800 dark:bg-gray-900">
      {/* Left: status + stats */}
      <div className="flex items-center gap-4">
        {isValid ? (
          <div className="flex items-center gap-1.5">
            <CircleCheck size={12} className="text-emerald-500" />
            <span className={`${LABEL} text-emerald-600 dark:text-emerald-400`}>Valid</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5" title={error?.message}>
            <CircleX size={12} className="text-red-500" />
            <span className={`${LABEL} text-red-600 dark:text-red-400`}>Invalid</span>
            {error && (
              <span className="max-w-[40ch] truncate font-mono text-[11px] text-red-600 dark:text-red-400">
                {error.message}
                {error.line ? ` (Ln ${error.line}${error.column ? `:${error.column}` : ''})` : ''}
              </span>
            )}
          </div>
        )}

        {stats && (
          <>
            <div className={SEP} />
            <Item
              label="Props"
              value={stats.properties}
              icon={<Database size={11} className="text-gray-400" />}
            />
            <div className={SEP} />
            <Item
              label="Size"
              value={`${(stats.sizeBytes / 1024).toFixed(1)} KB`}
            />
            <div className={SEP} />
            <Item
              label="Depth"
              value={stats.maxDepth}
              icon={<Layers size={11} className="text-gray-400" />}
            />
          </>
        )}
      </div>

      {/* Right: cursor */}
      <div className="flex items-center gap-3">
        {cursor && (
          <>
            <div className="flex items-center gap-1">
              <Hash size={10} className="text-gray-400" />
              <span className={LABEL}>Ln</span>
              <span className={VALUE}>{cursor.line}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className={LABEL}>Col</span>
              <span className={VALUE}>{cursor.col}</span>
            </div>
          </>
        )}
      </div>
    </footer>
  );
};

export default StatusBar;
