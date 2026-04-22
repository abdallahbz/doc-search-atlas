import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { DebugPanel } from '../components/debug/debug-panel';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Spinner } from '../components/ui/spinner';
import { getApiErrorMessage, searchAndIndexGoogle } from '../lib/api';
import { useUiStore } from '../stores/ui-store';

export function GoogleIndexPage() {
  const [query, setQuery] = useState('');
  const pushToast = useUiStore((state) => state.pushToast);

  const mutation = useMutation({
    mutationFn: searchAndIndexGoogle,
    onSuccess: (data) => {
      pushToast({
        title: 'Google indexing completed',
        description: `${data.indexed_count} documents indexed.`,
        tone: 'success',
      });
    },
    onError: (error) => {
      pushToast({
        title: 'Google indexing failed',
        description: getApiErrorMessage(error),
        tone: 'error',
      });
    },
  });

  const payload = useMemo(() => ({ query }), [query]);

  return (
    <div className="grid gap-6">
      <Card className="space-y-5">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Google search & auto-index</h2>
          <p className="mt-2 text-sm text-muted">Run a web query, let the backend fetch matching content, and add those pages to the dataset.</p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="site:example.com machine learning notes" />
          <Button onClick={() => mutation.mutate(query)} disabled={!query.trim() || mutation.isPending}>
            {mutation.isPending ? 'Searching...' : 'Search & Index'}
          </Button>
        </div>

        {mutation.isPending ? (
          <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-slate-50/80 p-4 text-sm text-muted dark:bg-slate-950/50">
            <Spinner />
            The backend is searching and indexing documents...
          </div>
        ) : null}

        {mutation.data ? (
          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            <Card className="bg-slate-50/70 dark:bg-slate-950/50">
              <p className="text-sm text-muted">Indexed documents</p>
              <p className="mt-3 text-4xl font-semibold text-foreground">{mutation.data.indexed_count}</p>
            </Card>
            <Card className="bg-slate-50/70 dark:bg-slate-950/50">
              <p className="text-sm font-medium text-foreground">Logs</p>
              <div className="mt-3 space-y-2 text-sm text-muted">
                {mutation.data.logs.length ? (
                  mutation.data.logs.map((log, index) => (
                    <div key={`${log}-${index}`} className="rounded-2xl bg-white/70 px-3 py-2 dark:bg-slate-900/70">
                      {log}
                    </div>
                  ))
                ) : (
                  <p>No logs were returned by the API.</p>
                )}
              </div>
            </Card>
          </div>
        ) : null}
      </Card>

      <DebugPanel title="Google Index Debug" payload={payload} response={mutation.data?.raw} />
    </div>
  );
}
