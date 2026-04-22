import { ChevronDown, ChevronUp, ExternalLink, Bookmark } from 'lucide-react';
import { useState } from 'react';
import type { SearchResult } from '../../types/api';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { cn, escapeRegExp, formatScore, normalizeUrl } from '../../lib/utils';
import { useUiStore } from '../../stores/ui-store';

type ResultCardProps = {
  result: SearchResult;
  query: string;
};

export function ResultCard({ result, query }: ResultCardProps) {
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [termsExpanded, setTermsExpanded] = useState(false);
  const showScores = useUiStore((state) => state.showScores);
  const showTermScores = useUiStore((state) => state.showTermScores);
  const bookmarks = useUiStore((state) => state.bookmarks);
  const toggleBookmark = useUiStore((state) => state.toggleBookmark);
  const scoreWidth = result.score ? `${Math.max(8, Math.min(result.score * 100, 100))}%` : '0%';
  const href = normalizeUrl(result.url);
  const terms = query
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 1);
  const highlightRegex = terms.length ? new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi') : null;
  const snippetParts = highlightRegex ? result.snippet.split(highlightRegex) : [result.snippet];

  return (
    <Card className="animate-fade-in">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground">{result.title}</h3>
              <button
                type="button"
                onClick={() => toggleBookmark(result.id)}
                className={cn(
                  'rounded-full p-1.5 transition',
                  bookmarks.includes(result.id) ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300' : 'text-muted hover:bg-slate-100 dark:hover:bg-slate-800',
                )}
                aria-label="Toggle bookmark"
              >
                <Bookmark size={16} className={bookmarks.includes(result.id) ? 'fill-current' : ''} />
              </button>
            </div>
            <p className="text-sm leading-6 text-muted">
              {snippetParts.map((part, index) =>
                terms.some((term) => part.toLowerCase() === term.toLowerCase()) ? (
                  <mark key={`${part}-${index}`} className="rounded bg-sky-100 px-1 text-slate-900 dark:bg-emerald-400/30 dark:text-white">
                    {part}
                  </mark>
                ) : (
                  <span key={`${part}-${index}`}>{part}</span>
                ),
              )}
            </p>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm text-accent transition hover:underline"
              >
                {result.url}
                <ExternalLink size={14} />
              </a>
            ) : null}
          </div>

          {showScores ? (
            <div className="w-full max-w-xs rounded-2xl border border-border/60 bg-slate-50/80 p-3 dark:bg-slate-950/50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Score</span>
                <span className="font-medium text-foreground">{formatScore(result.score)}</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 dark:from-emerald-500 dark:to-lime-400"
                  style={{ width: scoreWidth }}
                />
              </div>
            </div>
          ) : null}
        </div>

        {showTermScores && result.term_scores && Object.keys(result.term_scores).length > 0 ? (
          <div className="rounded-2xl border border-border/60 bg-slate-50/60 p-3 dark:bg-slate-950/40">
            <button
              type="button"
              onClick={() => setTermsExpanded((value) => !value)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="text-sm font-medium text-foreground">Keyword relevance</span>
              {termsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {termsExpanded ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(result.term_scores).map(([term, score]) => (
                  <div key={term} className="rounded-2xl bg-white/70 px-3 py-2 text-sm dark:bg-slate-900/70">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate text-foreground">{term}</span>
                      <span className="text-muted">{score.toFixed(3)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {result.raw ? (
          <Button variant="ghost" className="w-fit px-0 text-sm text-muted" onClick={() => setDetailsExpanded((value) => !value)}>
            {detailsExpanded ? 'Hide details' : 'Show details'}
          </Button>
        ) : null}

        {detailsExpanded && result.raw ? (
          <pre className="overflow-x-auto rounded-2xl border border-border/60 bg-slate-950 p-4 text-xs text-slate-100">
            {JSON.stringify(result.raw, null, 2)}
          </pre>
        ) : null}
      </div>
    </Card>
  );
}
