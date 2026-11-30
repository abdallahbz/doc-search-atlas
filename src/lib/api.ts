import axios from 'axios';
import type {
  DatasetDocument,
  GoogleIndexResponse,
  SearchPayload,
  SearchResponse,
  SearchResult,
} from '../types/api';
import { truncateWords } from './utils';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000',
});

const textIngestPath = import.meta.env.VITE_TEXT_INGEST_PATH ?? '/ingest/text';
const urlIngestPath = import.meta.env.VITE_URL_INGEST_PATH ?? '/ingest/url';

function pickObject(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function getString(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }
  return '';
}

function getNumber(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  return undefined;
}

function getTermScores(record: Record<string, unknown>) {
  const raw = record.term_scores;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  return Object.entries(raw as Record<string, unknown>).reduce<Record<string, number>>((acc, [key, value]) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      acc[key] = value;
    }
    return acc;
  }, {});
}

function normalizeSearchResult(item: unknown, index: number): SearchResult {
  const record = pickObject(item);
  const snippetSource =
    getString(record, 'snippet', 'header', 'content', 'text', 'body', 'preview') ||
    truncateWords(getString(record, 'document', 'page_content'), 20);

  return {
    id: getString(record, 'id', 'doc_id', '_id') || `result-${index}`,
    title: getString(record, 'title', 'name') || `Result ${index + 1}`,
    snippet: truncateWords(snippetSource || 'No preview available.', 20),
    url: getString(record, 'url', 'source', 'path'),
    score: getNumber(record, 'score', 'similarity', 'relevance'),
    term_scores: getTermScores(record),
    raw: item,
  };
}

function normalizeDatasetDocument(item: unknown, index: number): DatasetDocument {
  const record = pickObject(item);
  const content = getString(record, 'content', 'text', 'body', 'document');
  return {
    id: getString(record, 'id', '_id') || `doc-${index}`,
    title: getString(record, 'title', 'name') || `Document ${index + 1}`,
    snippet: truncateWords(getString(record, 'snippet', 'preview') || content || 'No preview available.', 24),
    url: getString(record, 'url', 'source'),
    path: getString(record, 'path', 'file_path'),
    content,
    raw: item,
  };
}

export async function searchDocuments(payload: SearchPayload): Promise<SearchResponse> {
  const response = await api.post('/search', payload);
  const raw = response.data;
  const record = pickObject(raw);
  const resultList = asArray<unknown>(record.results ?? raw);
  return {
    results: resultList.map(normalizeSearchResult),
    raw,
  };
}

export async function uploadDocument(file: File, onProgress?: (progress: number) => void) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress(progressEvent) {
      if (!progressEvent.total) {
        return;
      }
      onProgress?.(Math.round((progressEvent.loaded / progressEvent.total) * 100));
    },
  });
  return response.data;
}

export async function addTextDocument(payload: { title: string; content: string }) {
  const response = await api.post(textIngestPath, payload);
  return response.data;
}

export async function addUrlDocument(payload: { url: string }) {
  const response = await api.post(urlIngestPath, payload);
  return response.data;
}

export async function searchAndIndexGoogle(query: string): Promise<GoogleIndexResponse> {
  const response = await api.post('/search-and-index', { query });
  const raw = response.data;
  const record = pickObject(raw);
  return {
    indexed_count: getNumber(record, 'nb_docs_added', 'count', 'indexed') ?? 0,
    logs: asArray<string>(record.logs).filter((value) => typeof value === 'string'),
    raw,
  };
}

export async function fetchDataset() {
  const response = await api.get('/data');
  const raw = response.data;
  const items = asArray<unknown>(pickObject(raw).documents ?? raw);
  return items.map(normalizeDatasetDocument);
}

export async function fetchSnippets() {
  const response = await api.get('/snippets');
  const raw = response.data;
  const items = asArray<unknown>(pickObject(raw).documents ?? raw);
  return items.map(normalizeDatasetDocument);
}

export async function clearDataset() {
  const response = await api.get('/clear');
  return response.data;
}

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data;
    if (typeof detail === 'string') {
      return detail;
    }
    if (detail && typeof detail === 'object') {
      const message = (detail as Record<string, unknown>).detail;
      if (typeof message === 'string') {
        return message;
      }
    }
    return error.message;
  }
  return error instanceof Error ? error.message : 'Unexpected API error';
}
