export type SearchPayload = {
  query: string;
  limit: number;
  alpha: number;
};

export type SearchResult = {
  id: string;
  title: string;
  snippet: string;
  url?: string;
  score?: number;
  term_scores?: Record<string, number>;
  raw?: unknown;
};

export type SearchResponse = {
  results: SearchResult[];
  raw: unknown;
};

export type DatasetDocument = {
  id: string;
  title: string;
  snippet: string;
  url?: string;
  path?: string;
  content?: string;
  raw?: unknown;
};

export type GoogleIndexResponse = {
  indexed_count: number;
  logs: string[];
  raw: unknown;
};

export type ApiErrorShape = {
  message: string;
  details?: unknown;
};
