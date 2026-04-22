import type { RefObject } from 'react';
import { LoaderCircle, Mic, Search } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';

type SearchBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  alpha: number;
  onAlphaChange: (value: number) => void;
  limit: number;
  onLimitChange: (value: number) => void;
  onSubmit: () => void;
  isLoading?: boolean;
  inputRef?: RefObject<HTMLInputElement>;
  onVoiceSearch?: () => void;
  isListening?: boolean;
  voiceSupported?: boolean;
  voiceStatus?: string;
};

export function SearchBar({
  query,
  onQueryChange,
  alpha,
  onAlphaChange,
  limit,
  onLimitChange,
  onSubmit,
  isLoading,
  inputRef,
  onVoiceSearch,
  isListening = false,
  voiceSupported = false,
  voiceStatus,
}: SearchBarProps) {
  return (
    <Card className="overflow-hidden bg-gradient-to-br from-white/90 via-white/75 to-sky-100/70 dark:from-slate-950/80 dark:via-slate-900/80 dark:to-emerald-950/40">
      <div className="mx-auto max-w-4xl space-y-6 py-6 md:py-10">
        <div className="text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-muted">Hybrid Search</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground md:text-5xl">Search your documents</h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-muted md:text-base">
            Blend semantic and keyword ranking, inspect result terms, and move across your indexed knowledge base.
          </p>
        </div>

        <div className="rounded-[28px] border border-border/60 bg-panel/90 p-4 shadow-soft backdrop-blur-xl">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
              <Input
                ref={inputRef}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    onSubmit();
                  }
                }}
                className="h-14 rounded-3xl pl-11 pr-14 text-base"
                placeholder="Ask about contracts, meeting notes, links, papers..."
              />
              {voiceSupported ? (
                <button
                  type="button"
                  onClick={onVoiceSearch}
                  className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-white/80 text-muted transition hover:border-accent hover:text-accent dark:bg-slate-950/70"
                  aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
                  title={isListening ? 'Stop voice search' : 'Start voice search'}
                >
                  {isListening ? <LoaderCircle size={16} className="animate-spin text-accent" /> : <Mic size={16} />}
                </button>
              ) : null}
            </div>
            <Button onClick={onSubmit} className="h-14 rounded-3xl px-6" disabled={isLoading}>
              {isLoading ? 'Searching...' : 'Search'}
            </Button>
          </div>

          {voiceSupported || voiceStatus ? (
            <p className="mt-3 min-h-5 text-sm text-muted">
              {voiceStatus ?? (voiceSupported ? 'Voice search is ready.' : 'Voice search is not available in this browser.')}
            </p>
          ) : null}

          <div className="mt-6 grid gap-4 md:grid-cols-[1fr_180px]">
            <label className="space-y-2">
              <div className="flex items-center justify-between text-sm text-muted">
                <span>Semantic vs Keyword balance</span>
                <span className="font-medium text-foreground">{alpha.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={alpha}
                onChange={(event) => onAlphaChange(Number(event.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-sky-600 dark:bg-slate-800 dark:accent-emerald-400"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm text-muted">Result limit</span>
              <select
                value={limit}
                onChange={(event) => onLimitChange(Number(event.target.value))}
                className="h-11 w-full rounded-2xl border border-border/60 bg-white/80 px-4 text-sm text-foreground outline-none transition focus:border-accent dark:bg-slate-950/60"
              >
                {[10, 20, 30, 50, 75, 100].map((value) => (
                  <option key={value} value={value}>
                    {value} results
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
    </Card>
  );
}
