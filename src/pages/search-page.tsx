import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import { searchDocuments, getApiErrorMessage } from '../lib/api';
import { SearchBar } from '../components/search/search-bar';
import { ResultCard } from '../components/search/result-card';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Spinner } from '../components/ui/spinner';
import { DebugPanel } from '../components/debug/debug-panel';
import { useUiStore } from '../stores/ui-store';

type SpeechRecognitionConstructor = new () => SpeechRecognition;

type SpeechRecognitionResultAlternative = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  0: SpeechRecognitionResultAlternative;
  isFinal: boolean;
  length: number;
};

type SpeechRecognitionEvent = Event & {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionErrorEvent = Event & {
  error: string;
};

type SpeechRecognition = EventTarget & {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
};

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function SearchPage() {
  const [query, setQuery] = useState('');
  const [alpha, setAlpha] = useState(0.5);
  const [limit, setLimit] = useState(20);
  const [voiceStatus, setVoiceStatus] = useState<string | undefined>();
  const [isListening, setIsListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const addSearchHistory = useUiStore((state) => state.addSearchHistory);
  const searchHistory = useUiStore((state) => state.searchHistory);
  const pushToast = useUiStore((state) => state.pushToast);
  const showScores = useUiStore((state) => state.showScores);
  const showTermScores = useUiStore((state) => state.showTermScores);
  const toggleScores = useUiStore((state) => state.toggleScores);
  const toggleTermScores = useUiStore((state) => state.toggleTermScores);
  const toggleDebugPanel = useUiStore((state) => state.toggleDebugPanel);
  const showDebugPanel = useUiStore((state) => state.showDebugPanel);
  const SpeechRecognitionApi = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const voiceSupported = Boolean(SpeechRecognitionApi);
  
  const searchMutation = useMutation({
    mutationFn: searchDocuments,
    onSuccess: (_, payload) => {
      if (payload.query.trim()) {
        addSearchHistory(payload.query.trim());
      }
    },
    onError: (error) => {
      pushToast({
        title: 'Search failed',
        description: getApiErrorMessage(error),
        tone: 'error',
      });
    },
  });

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    };
  }, []);

  const requestPayload = useMemo(
    () => ({
      query,
      alpha,
      limit,
    }),
    [alpha, limit, query],
  );

  function handleSearch(nextQuery = query) {
    if (!nextQuery.trim()) {
      pushToast({
        title: 'Enter a search query',
        description: 'The search request requires a query string.',
        tone: 'info',
      });
      return;
    }
    searchMutation.mutate({ query: nextQuery.trim(), alpha, limit });
  }

  function handleVoiceSearch() {
    if (!SpeechRecognitionApi) {
      setVoiceStatus('Voice search is not supported in this browser.');
      pushToast({
        title: 'Voice search unavailable',
        description: 'Use a Chromium-based browser with microphone access to enable speech recognition.',
        tone: 'info',
      });
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognitionApi();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim();

      if (!transcript) {
        return;
      }

      setQuery(transcript);
      setVoiceStatus('Listening...');
      inputRef.current?.focus();

      const latestResult = event.results[event.results.length - 1];
      if (latestResult?.isFinal) {
        setVoiceStatus(`Captured: "${transcript}"`);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      recognitionRef.current = null;

      const message =
        event.error === 'not-allowed'
          ? 'Microphone access was blocked.'
          : event.error === 'no-speech'
            ? 'No speech was detected.'
            : `Voice search failed: ${event.error}.`;

      setVoiceStatus(message);
      pushToast({
        title: 'Voice search failed',
        description: message,
        tone: 'error',
      });
    };

    recognition.onend = () => {
      const nextQuery = inputRef.current?.value.trim() ?? query.trim();
      setIsListening(false);
      recognitionRef.current = null;

      if (nextQuery) {
        setVoiceStatus(`Captured: "${nextQuery}"`);
        handleSearch(nextQuery);
      } else {
        setVoiceStatus('Voice search stopped.');
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    setVoiceStatus('Listening...');
    recognition.start();
  }

  return (
    <div className="space-y-6">
      <SearchBar
        query={query}
        onQueryChange={setQuery}
        alpha={alpha}
        onAlphaChange={setAlpha}
        limit={limit}
        onLimitChange={setLimit}
        onSubmit={() => handleSearch()}
        isLoading={searchMutation.isPending}
        inputRef={inputRef}
        onVoiceSearch={handleVoiceSearch}
        isListening={isListening}
        voiceSupported={voiceSupported}
        voiceStatus={voiceStatus}
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={toggleScores}>
            <SlidersHorizontal size={16} className="mr-2" />
            Scores: {showScores ? 'On' : 'Off'}
          </Button>
          <Button variant="secondary" onClick={toggleTermScores}>
            Term Scores: {showTermScores ? 'On' : 'Off'}
          </Button>
          <Button variant="secondary" onClick={toggleDebugPanel}>
            Debug: {showDebugPanel ? 'On' : 'Off'}
          </Button>
        </div>

        {searchHistory.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {searchHistory.map((item) => (
              <button
                key={item.createdAt}
                type="button"
                onClick={() => {
                  setQuery(item.query);
                  handleSearch(item.query);
                }}
                className="rounded-full border border-border/60 px-3 py-1.5 text-sm text-muted transition hover:bg-slate-100 hover:text-foreground dark:hover:bg-slate-800"
              >
                {item.query}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {searchMutation.isPending ? (
        <Card className="flex items-center gap-3">
          <Spinner />
          <p className="text-sm text-muted">Querying the search API...</p>
        </Card>
      ) : null}

      {searchMutation.data?.results.length ? (
        <div className="grid gap-4">
          {searchMutation.data.results
            .slice()
            .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
            .map((result) => (
              <ResultCard key={result.id} result={result} query={query} />
            ))}
        </div>
      ) : searchMutation.data ? (
        <Card>
          <p className="text-sm text-muted">No results returned for this query.</p>
        </Card>
      ) : null}

      <DebugPanel title="Search Debug" payload={requestPayload} response={searchMutation.data?.raw} />
    </div>
  );
}
