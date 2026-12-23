import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import type { ToastMessage } from '../types/library';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.kind === 'success';
        const isError = toast.kind === 'error';

        const iconClass = isSuccess
          ? 'text-emerald-600'
          : isError
          ? 'text-rose-600'
          : 'text-[#0284C7]';

        const borderClass = isSuccess
          ? 'border-emerald-200'
          : isError
          ? 'border-rose-200'
          : 'border-[#BAE6FD]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-toast-in bg-white border ${borderClass} rounded-xl shadow-lg px-4 py-3 flex items-start gap-3`}
          >
            <span className={`mt-0.5 shrink-0 ${iconClass}`}>
              {isSuccess ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : isError ? (
                <AlertCircle className="w-5 h-5" />
              ) : (
                <Info className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#0B1F3A] leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded-md transition-colors cursor-pointer shrink-0"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
