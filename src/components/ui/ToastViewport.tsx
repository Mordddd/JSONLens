import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore, type Toast } from './Toast';

const AUTO_DISMISS_MS = 3000;

const ICONS = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
} as const;

const STYLES = {
  info: 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200',
  success: 'border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200',
  error: 'border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200',
} as const;

const ICON_STYLES = {
  info: 'text-gray-500',
  success: 'text-emerald-500',
  error: 'text-red-500',
} as const;

const ToastCard = ({ toast }: { toast: Toast }) => {
  const dismiss = useToastStore((s) => s.dismiss);
  const [leaving, setLeaving] = useState(false);
  const Icon = ICONS[toast.type];

  useEffect(() => {
    const t = setTimeout(() => setLeaving(true), AUTO_DISMISS_MS - 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 shadow-lg min-w-[260px] max-w-sm transition-all duration-200 ${
        leaving ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100'
      } ${STYLES[toast.type]}`}
    >
      <Icon size={14} className={`shrink-0 ${ICON_STYLES[toast.type]}`} />
      <span className="flex-1 text-xs">{toast.message}</span>
      <button
        onClick={() => dismiss(toast.id)}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
        aria-label="Dismiss"
      >
        <X size={12} />
      </button>
    </div>
  );
};

export const ToastViewport = () => {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) => setTimeout(() => dismiss(t.id), AUTO_DISMISS_MS));
    return () => timers.forEach(clearTimeout);
  }, [toasts, dismiss]);

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 pointer-events-auto">
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} />
      ))}
    </div>
  );
};
