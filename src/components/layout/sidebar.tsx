import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Database, Globe2, Moon, Search, Sparkles, SunMedium, Trash2, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { clearDataset, getApiErrorMessage } from '../../lib/api';
import { Button } from '../ui/button';
import { useTheme } from '../../providers/theme-provider';
import { cn } from '../../lib/utils';
import { useUiStore } from '../../stores/ui-store';

const navItems = [
  { to: '/', label: 'Search', icon: Search },
  { to: '/ingest', label: 'Ingest', icon: Sparkles },
  { to: '/dataset', label: 'Dataset', icon: Database },
  { to: '/google-index', label: 'Google Index', icon: Globe2 },
];

export function Sidebar() {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((state) => state.pushToast);
  const clearMutation = useMutation({
    mutationFn: clearDataset,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dataset'] });
      pushToast({
        title: 'Dataset cleared',
        description: 'The indexed dataset was removed successfully.',
        tone: 'success',
      });
      setIsConfirmOpen(false);
    },
    onError: (error) => {
      pushToast({
        title: 'Clear failed',
        description: getApiErrorMessage(error),
        tone: 'error',
      });
    },
  });

  return (
    <aside className="w-full shrink-0 rounded-[28px] border border-border/60 bg-panel/75 p-4 shadow-soft backdrop-blur-xl lg:w-72">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-muted">Personal Search</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Atlas</h1>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-full border border-border/60 bg-white/70 p-2 text-foreground transition hover:scale-105 dark:bg-slate-900/60"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <SunMedium size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <nav className="mt-8 space-y-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition',
                isActive
                  ? 'bg-slate-900 text-white shadow-soft dark:bg-white dark:text-slate-900'
                  : 'text-muted hover:bg-slate-100/80 hover:text-foreground dark:hover:bg-slate-800/70',
              )
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-8 rounded-3xl border border-border/60 bg-gradient-to-br from-sky-500/10 to-emerald-500/10 p-4">
        <p className="text-sm font-medium text-foreground">Hybrid retrieval</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Search across uploaded files, scraped pages, and indexed results with keyword and semantic balance.
        </p>
      </div>

      <div className="mt-6">
        <Button
          type="button"
          variant="danger"
          className="w-full gap-2"
          onClick={() => setIsConfirmOpen(true)}
          disabled={clearMutation.isPending}
        >
          <Trash2 size={16} />
          Clear Data
        </Button>
      </div>

      {isConfirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[28px] border border-border/60 bg-panel p-6 shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Clear dataset?</h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                  This will send a request to <span className="font-medium text-foreground">/clear</span> and remove the indexed data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="rounded-full border border-border/60 p-2 text-muted transition hover:text-foreground"
                aria-label="Close clear confirmation"
                disabled={clearMutation.isPending}
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-6 flex gap-3">
              <Button
                type="button"
                variant="danger"
                className="flex-1"
                onClick={() => clearMutation.mutate()}
                disabled={clearMutation.isPending}
              >
                {clearMutation.isPending ? 'Clearing...' : 'Yes'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setIsConfirmOpen(false)}
                disabled={clearMutation.isPending}
              >
                No
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
