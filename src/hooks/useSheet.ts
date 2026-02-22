'use client';

import { useState, useCallback, useEffect } from 'react';
import type { SheetDetail, ChordFingering, Difficulty } from '@/types/database';
import type { Instrument } from '@/hooks/useSearch';

interface UseSheetState {
  sheet: SheetDetail | null;
  chordFingerings: Record<string, ChordFingering>;
  instrument: Instrument;
  difficulty: Difficulty;
  showPronunciation: boolean;
  isFavorited: boolean;
  isLoading: boolean;
  error: string | null;
}

interface UseSheetActions {
  setInstrument: (i: Instrument) => void;
  setDifficulty: (d: Difficulty) => void;
  togglePronunciation: () => void;
  toggleFavorite: () => void;
  reload: () => Promise<void>;
}

export function useSheet(
  sheetId: string,
  initialInstrument: Instrument = 'guitar',
  initialDifficulty: Difficulty = 'intermediate',
): UseSheetState & UseSheetActions {
  const [sheet, setSheet] = useState<SheetDetail | null>(null);
  const [chordFingerings, setChordFingerings] = useState<Record<string, ChordFingering>>({});
  const [instrument, setInstrument] = useState<Instrument>(initialInstrument);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [showPronunciation, setShowPronunciation] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSheet = useCallback(async () => {
    if (!sheetId) return;
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ instrument });
      const res = await fetch(`/api/sheets/${sheetId}?${params}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error('악보를 찾을 수 없습니다.');
        throw new Error(`악보 로드 실패 (${res.status})`);
      }
      const data = await res.json();
      setSheet(data.sheet);
      setChordFingerings(data.chordFingerings ?? {});
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '악보 로드 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [sheetId, instrument]);

  // 악기 변경 시 핑거링 다시 로드
  const handleInstrumentChange = useCallback((i: Instrument) => {
    setInstrument(i);
  }, []);

  useEffect(() => {
    void fetchSheet();
  }, [fetchSheet]);

  // 즐겨찾기 상태 로컬스토리지에서 초기화
  useEffect(() => {
    if (!sheetId) return;
    try {
      const stored = localStorage.getItem('guitarcode-favorites');
      const favs: string[] = stored ? JSON.parse(stored) : [];
      setIsFavorited(favs.includes(sheetId));
    } catch { /* noop */ }
  }, [sheetId]);

  const toggleFavorite = useCallback(() => {
    setIsFavorited((prev) => {
      const next = !prev;
      try {
        const stored = localStorage.getItem('guitarcode-favorites');
        const favs: string[] = stored ? JSON.parse(stored) : [];
        const updated = next
          ? [...favs.filter((id) => id !== sheetId), sheetId]
          : favs.filter((id) => id !== sheetId);
        localStorage.setItem('guitarcode-favorites', JSON.stringify(updated.slice(0, 10)));
      } catch { /* noop */ }
      return next;
    });

    // API 호출 (인증된 경우)
    const method = isFavorited ? 'DELETE' : 'POST';
    const url = isFavorited ? `/api/favorites/${sheetId}` : '/api/favorites';
    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify({ sheetId }) : undefined,
    }).catch(() => { /* 인증 오류 시 로컬에만 저장 */ });
  }, [sheetId, isFavorited]);

  const togglePronunciation = useCallback(() => {
    setShowPronunciation((prev) => !prev);
  }, []);

  return {
    sheet,
    chordFingerings,
    instrument,
    difficulty,
    showPronunciation,
    isFavorited,
    isLoading,
    error,
    setInstrument: handleInstrumentChange,
    setDifficulty,
    togglePronunciation,
    toggleFavorite,
    reload: fetchSheet,
  };
}
