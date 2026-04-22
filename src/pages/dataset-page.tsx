import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DatasetTable } from '../components/dataset/dataset-table';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { fetchDataset, fetchSnippets, getApiErrorMessage } from '../lib/api';
import { useUiStore } from '../stores/ui-store';

const PAGE_SIZE = 8;

export function DatasetPage() {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const [useSnippets, setUseSnippets] = useState(false);
  const pushToast = useUiStore((state) => state.pushToast);

  const query = useQuery({
    queryKey: ['dataset', useSnippets],
    queryFn: useSnippets ? fetchSnippets : fetchDataset,
  });

  useEffect(() => {
    if (!query.error) {
      return;
    }
    pushToast({
      title: 'Dataset load failed',
      description: getApiErrorMessage(query.error),
      tone: 'error',
    });
  }, [pushToast, query.error]);

  const filteredDocuments = useMemo(() => {
    const documents = query.data ?? [];
    const normalizedFilter = filter.trim().toLowerCase();
    if (!normalizedFilter) {
      return documents;
    }
    return documents.filter((document) =>
      [document.title, document.snippet, document.path, document.url]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalizedFilter)),
    );
  }, [filter, query.data]);

  const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedDocuments = filteredDocuments.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="grid gap-6">
      <Card className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Dataset viewer</h1>
          <p className="mt-2 text-sm text-muted">Inspect your indexed documents from the full dataset or snippet previews endpoint.</p>
        </div>
        <Button variant="secondary" onClick={() => setUseSnippets((value) => !value)}>
          Source: {useSnippets ? '/snippets' : '/data'}
        </Button>
      </Card>

      {query.isLoading ? (
        <Card>
          <p className="text-sm text-muted">Loading dataset...</p>
        </Card>
      ) : (
        <DatasetTable
          documents={paginatedDocuments}
          filter={filter}
          onFilterChange={(value) => {
            setPage(1);
            setFilter(value);
          }}
          page={currentPage}
          totalPages={totalPages}
          onNextPage={() => setPage((value) => Math.min(value + 1, totalPages))}
          onPreviousPage={() => setPage((value) => Math.max(value - 1, 1))}
        />
      )}
    </div>
  );
}
