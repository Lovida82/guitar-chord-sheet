'use client';

import { useState, useCallback } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Header from '@/components/common/Header';
import MobileTabBar from '@/components/common/MobileTabBar';
import SheetViewer from '@/components/sheet/SheetViewer';
import InstrumentToggle from '@/components/controls/InstrumentToggle';
import DifficultySelector from '@/components/controls/DifficultySelector';
import PronunciationToggle from '@/components/controls/PronunciationToggle';
import LoadingSpinner, { SheetViewerSkeleton } from '@/components/common/LoadingSpinner';
import ErrorBoundary, { ErrorMessage } from '@/components/common/ErrorBoundary';
import { useSheet } from '@/hooks/useSheet';
import { useChordConverter } from '@/hooks/useChordConverter';
import type { SheetSection } from '@/types/database';
import type { Instrument } from '@/hooks/useSearch';
import type { Difficulty } from '@/types/database';

// MIDI 플레이어 동적 임포트 (SSR 비활성화 - Web Audio API)
const MidiPlayer = dynamic(() => import('@/components/player/MidiPlayer'), {
  ssr: false,
  loading: () => (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 h-22 z-50 md:mb-0 mb-16 flex items-center justify-center">
      <LoadingSpinner size="sm" message="플레이어 로딩 중..." />
    </div>
  ),
});

export default function SheetPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = params?.id as string;

  // URL 파라미터에서 초기 상태 읽기
  const urlInstrument = searchParams?.get('instrument') as Instrument | null;
  const urlDifficulty = searchParams?.get('difficulty') as Difficulty | null;

  const {
    sheet,
    instrument,
    difficulty,
    showPronunciation,
    isFavorited,
    isLoading,
    error,
    setInstrument,
    setDifficulty,
    togglePronunciation,
    toggleFavorite,
    reload,
  } = useSheet(
    id,
    urlInstrument ?? 'guitar',
    urlDifficulty ?? 'intermediate',
  );

  const [currentTick, setCurrentTick] = useState(0);
  const [playingChord, setPlayingChord] = useState<string | undefined>(undefined);
  const [selectedSection, setSelectedSection] = useState<SheetSection | null>(null);

  const { substitutedChords } = useChordConverter(
    sheet?.sheetData?.chords ?? [],
    difficulty,
  );

  // URL에 설정 상태 반영
  const updateUrl = useCallback(
    (newInstrument?: Instrument, newDifficulty?: Difficulty) => {
      const params = new URLSearchParams();
      if (newInstrument ?? instrument) params.set('instrument', newInstrument ?? instrument);
      if (newDifficulty ?? difficulty) params.set('difficulty', newDifficulty ?? difficulty);
      router.replace(`/sheet/${id}?${params}`, { scroll: false });
    },
    [id, instrument, difficulty, router],
  );

  const handleInstrumentChange = (i: Instrument) => {
    setInstrument(i);
    updateUrl(i, undefined);
  };

  const handleDifficultyChange = (d: Difficulty) => {
    setDifficulty(d);
    updateUrl(undefined, d);
  };

  const handleSectionClick = useCallback((section: SheetSection) => {
    setSelectedSection(section);
  }, []);

  const handleChordClick = useCallback((chord: string) => {
    setPlayingChord(chord);
    setTimeout(() => setPlayingChord(undefined), 2000);
  }, []);

  const handleTickUpdate = useCallback((tick: number) => {
    setCurrentTick(tick);
  }, []);

  const handleSectionChange = useCallback((index: number) => {
    const section = sheet?.sheetData?.sections?.[index];
    if (section) setSelectedSection(section);
  }, [sheet]);

  const handleReset = useCallback(() => {
    setDifficulty('intermediate');
    setInstrument('guitar');
    updateUrl('guitar', 'intermediate');
  }, [setDifficulty, setInstrument, updateUrl]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header backHref="/" />
        <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 pb-48">
          <SheetViewerSkeleton />
        </main>
        <MobileTabBar />
      </div>
    );
  }

  if (error || !sheet) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header backHref="/" />
        <main className="flex-1 flex items-center justify-center px-4">
          <ErrorMessage message={error ?? '악보를 찾을 수 없습니다.'} onRetry={reload} />
        </main>
        <MobileTabBar />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header backHref="/search" />

        {/* 악보 헤더 */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
          <div className="max-w-4xl mx-auto flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 font-serif" lang="ja">
                {sheet.title}
              </h1>
              <p className="text-gray-600 mt-0.5">{sheet.artist}</p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500">
                {sheet.bpm && (
                  <span className="font-mono" aria-label={`BPM: ${sheet.bpm}`}>BPM: {sheet.bpm}</span>
                )}
                {sheet.key && <span>조성: {sheet.key}</span>}
                {sheet.timeSignature && <span>박자: {sheet.timeSignature}</span>}
                <span className="capitalize text-gray-400">출처: {sheet.source}</span>
              </div>
            </div>

            {/* 즐겨찾기 버튼 */}
            <button
              type="button"
              onClick={toggleFavorite}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex-shrink-0 ${
                isFavorited
                  ? 'bg-red-50 text-red-500 hover:bg-red-100'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              aria-pressed={isFavorited}
              aria-label={isFavorited ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            >
              <HeartIcon className="w-4 h-4" filled={isFavorited} />
              <span className="hidden sm:inline">{isFavorited ? '저장됨' : '저장'}</span>
            </button>
          </div>
        </div>

        {/* 설정 패널 (Sticky) */}
        <div className="sticky top-16 z-30 bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* 악기 전환 */}
              <InstrumentToggle
                value={instrument}
                onChange={handleInstrumentChange}
                size="sm"
              />

              {/* 난이도 선택 */}
              <DifficultySelector
                value={difficulty}
                onChange={handleDifficultyChange}
                size="sm"
              />

              {/* 발음 토글 */}
              <PronunciationToggle
                value={showPronunciation}
                onChange={togglePronunciation}
                size="sm"
              />

              {/* 대체 코드 현황 */}
              {substitutedChords.length > 0 && (
                <div className="flex items-center gap-2 text-xs text-gray-500 ml-auto">
                  {substitutedChords.slice(0, 3).map((s) => (
                    <span key={`${s.original}-${s.substitute}`} className="substitute-badge">
                      {s.original}→{s.substitute} ({s.count})
                    </span>
                  ))}
                  {substitutedChords.length > 3 && (
                    <span className="text-gray-400">+{substitutedChords.length - 3}</span>
                  )}
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-gray-400 hover:text-gray-600 underline"
                    aria-label="원본 코드로 복구"
                  >
                    복구
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 악보 본문 */}
        <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 pb-48">
          <SheetViewer
            sheet={sheet}
            instrument={instrument}
            difficulty={difficulty}
            showPronunciation={showPronunciation}
            currentTick={currentTick}
            onSectionClick={handleSectionClick}
            onChordClick={handleChordClick}
            playingChord={playingChord}
          />
        </main>

        {/* MIDI 플레이어 (하단 고정) */}
        <MidiPlayer
          midiUrl={sheet.midiUrl}
          sections={sheet.sheetData.sections}
          initialBpm={sheet.bpm ?? 120}
          onTickUpdate={handleTickUpdate}
          onSectionChange={handleSectionChange}
        />

        <MobileTabBar />
      </div>
    </ErrorBoundary>
  );
}

function HeartIcon({ className, filled }: { className?: string; filled?: boolean }) {
  if (filled) {
    return (
      <svg className={className} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
    </svg>
  );
}
