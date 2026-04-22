import { useEffect } from 'react';
import { CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { useUiStore } from '../../stores/ui-store';
import { cn } from '../../lib/utils';

export function ToastViewport() {
  const toasts = useUiStore((state) => state.toasts);
  const dismissToast = useUiStore((state) => state.dismissToast);

  useEffect(() => {
    if (!toasts.length) {
      return;
    }
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dismissToast(toast.id);
      }, 3500),
    );
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [dismissToast, toasts]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-3">
      {toasts.map((toast) => {
        const Icon = toast.tone === 'error' ? TriangleAlert : toast.tone === 'success' ? CheckCircle2 : Info;
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto animate-slide-up rounded-2xl border border-border/70 bg-panel/90 p-4 shadow-soft backdrop-blur-xl',
              toast.tone === 'error' && 'border-danger/40',
              toast.tone === 'success' && 'border-success/40',
            )}
          >
            <div className="flex items-start gap-3">
              <Icon size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">{toast.title}</p>
                {toast.description ? <p className="mt-1 text-sm text-muted">{toast.description}</p> : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
