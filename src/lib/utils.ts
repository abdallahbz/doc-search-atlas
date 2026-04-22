export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function truncateWords(text: string, wordCount = 20) {
  const words = text.trim().split(/\s+/);
  if (words.length <= wordCount) {
    return text;
  }
  return `${words.slice(0, wordCount).join(' ')}...`;
}

export function formatScore(score?: number) {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return 'N/A';
  }
  return `${Math.round(score * 100)}%`;
}

export function normalizeUrl(value?: string) {
  if (!value) {
    return undefined;
  }
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  return `https://${value}`;
}

export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function highlightText(text: string, query: string) {
  const terms = query
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 1);

  if (!terms.length) {
    return [text];
  }

  const regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  return text.split(regex);
}
