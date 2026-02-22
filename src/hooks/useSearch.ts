'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type { SheetSummary, SearchResponse } from '@/types/database';

export type Instrument = 'guitar' | 'ukulele';

interface UseSearchState {
  query: string;
  instrument: Instrument;
  results: SheetSummary[];
  total: number;
  page: number;
  isLoading: boolean;
  error: string | null;
  hasSearched: boolean;
  cached: boolean;
}

interface UseSearchActions {
  setQuery: (q: string) => void;
  setInstrument: (i: Instrument) => void;
  search: (q?: string, i?: Instrument, p?: number) => Promise<void>;
  loadMore: () => Promise<void>;
  reset: () => void;
}

const LIMIT = 20;

export function useSearch(
  initialQuery = '',
  initialInstrument: Instrument = 'guitar',
): UseSearchState & UseSearchActions {
  const [query, setQuery] = useState(initialQuery);
  const [instrument, setInstrument] = useState<Instrument>(initialInstrument);
  const [results, setResults] = useState<SheetSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [cached, setCached] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const search = useCallback(
    async (q?: string, i?: Instrument, p = 1) => {
      const searchQuery = q ?? query;
      const searchInstrument = i ?? instrument;

      if (!searchQuery.trim()) return;

      // 이전 요청 취소
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setIsLoading(true);
      setError(null);
      if (p === 1) {
        setResults([]);
        setTotal(0);
      }
      setHasSearched(true);

      try {
        const params = new URLSearchParams({
          q: searchQuery.trim(),
          instrument: searchInstrument,
          page: String(p),
          limit: String(LIMIT),
        });

        const res = await fetch(`/api/search?${params}`, {
          signal: abortRef.current.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? `검색 오류 (${res.status})`);
        }

        const data: SearchResponse = await res.json();

        if (p === 1) {
          setResults(data.results);
        } else {
          setResults((prev) => [...prev, ...data.results]);
        }
        setTotal(data.total);
        setPage(p);
        setCached(data.cached);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '검색 중 오류가 발생했습니다.');
      } finally {
        setIsLoading(false);
      }
    },
    [query, instrument],
  );

  const loadMore = useCallback(async () => {
    if (isLoading || results.length >= total) return;
    await search(undefined, undefined, page + 1);
  }, [isLoading, results.length, total, page, search]);

  const reset = useCallback(() => {
    setQuery('');
    setResults([]);
    setTotal(0);
    setPage(1);
    setError(null);
    setHasSearched(false);
    setCached(false);
  }, []);

  // 컴포넌트 언마운트 시 abort
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  return {
    query,
    instrument,
    results,
    total,
    page,
    isLoading,
    error,
    hasSearched,
    cached,
    setQuery,
    setInstrument,
    search,
    loadMore,
    reset,
  };
}

// 최근 검색어 훅
export function useRecentSearches() {
  const KEY = 'guitarcode-recent-searches';
  const MAX = 10;

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(KEY);
      return stored ? (JSON.parse(stored) as string[]) : [];
    } catch {
      return [];
    }
  });

  const addSearch = useCallback((q: string) => {
    if (!q.trim()) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s !== q.trim());
      const next = [q.trim(), ...filtered].slice(0, MAX);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch { /* noop */ }
      return next;
    });
  }, []);

  const removeSearch = useCallback((q: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((s) => s !== q);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch { /* noop */ }
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setRecentSearches([]);
    try { localStorage.removeItem(KEY); } catch { /* noop */ }
  }, []);

  return { recentSearches, addSearch, removeSearch, clearAll };
}
