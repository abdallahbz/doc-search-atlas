import { ExternalLink } from 'lucide-react';
import type { DatasetDocument } from '../../types/api';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { normalizeUrl } from '../../lib/utils';

type DatasetTableProps = {
  documents: DatasetDocument[];
  filter: string;
  onFilterChange: (value: string) => void;
  page: number;
  totalPages: number;
  onNextPage: () => void;
  onPreviousPage: () => void;
};

export function DatasetTable({
  documents,
  filter,
  onFilterChange,
  page,
  totalPages,
  onNextPage,
  onPreviousPage,
}: DatasetTableProps) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Indexed documents</h2>
          <p className="mt-1 text-sm text-muted">Browse, filter, and inspect the current dataset.</p>
        </div>
        <div className="w-full max-w-sm">
          <Input value={filter} onChange={(event) => onFilterChange(event.target.value)} placeholder="Filter by title, snippet, path..." />
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-border/60">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border/60 text-sm">
            <thead className="bg-slate-50/90 dark:bg-slate-950/70">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-muted">Title</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Snippet</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 bg-white/70 dark:bg-slate-900/50">
              {documents.map((document) => {
                const href = normalizeUrl(document.url);
                return (
                  <tr key={document.id} className="align-top">
                    <td className="px-4 py-4">
                      <p className="font-medium text-foreground">{document.title}</p>
                    </td>
                    <td className="px-4 py-4 text-muted">{document.snippet}</td>
                    <td className="px-4 py-4">
                      {href ? (
                        <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                          {document.url}
                          <ExternalLink size={14} />
                        </a>
                      ) : (
                        <span className="text-muted">{document.path ?? 'Local document'}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onPreviousPage} disabled={page <= 1}>
            Previous
          </Button>
          <Button variant="secondary" onClick={onNextPage} disabled={page >= totalPages}>
            Next
          </Button>
        </div>
      </div>
    </Card>
  );
}
