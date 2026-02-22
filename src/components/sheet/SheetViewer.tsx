'use client';

import { useState, useCallback, useRef } from 'react';
import type { SheetDetail, SheetSection, LyricLine, Difficulty } from '@/types/database';
import type { Instrument } from '@/hooks/useSearch';
import ChordGrid from '@/components/chord/ChordGrid';
import LyricsDisplay from './LyricsDisplay';
import ChordLine from './ChordLine';
import { useChordConverter } from '@/hooks/useChordConverter';

interface SheetViewerProps {
  sheet: SheetDetail;
  instrument: Instrument;
  difficulty: Difficulty;
  showPronunciation: boolean;
  currentTick?: number;
  onSectionClick?: (section: SheetSection) => void;
  onChordClick?: (chord: string) => void;
  playingChord?: string;
}

export default function SheetViewer({
  sheet,
  instrument,
  difficulty,
  showPronunciation,
  currentTick,
  onSectionClick,
  onChordClick,
  playingChord,
}: SheetViewerProps) {
  const [activeSectionIndex, setActiveSectionIndex] = useState<number | null>(null);
  const sectionRefs = useRef<Map<number, HTMLElement>>(new Map());
  const { convertChord } = useChordConverter(sheet.sheetData.chords, difficulty);

  // currentTick에서 현재 활성 섹션 계산
  const currentSectionIndex =
    currentTick !== undefined
      ? (sheet.sheetData.sections.findIndex(
          (s) => currentTick >= s.startTick && currentTick <= s.endTick,
        ) ?? null)
      : activeSectionIndex;

  const handleSectionClick = useCallback(
    (section: SheetSection) => {
      setActiveSectionIndex(section.index);
      onSectionClick?.(section);
    },
    [onSectionClick],
  );

  const handleLineClick = useCallback(
    (sectionIndex: number) => {
      const section = sheet.sheetData.sections[sectionIndex];
      if (section) {
        handleSectionClick(section);
      }
    },
    [sheet.sheetData.sections, handleSectionClick],
  );

  // 가사 라인을 섹션별로 그룹화
  const lyricsBySection = useCallback((): Map<number, LyricLine[]> => {
    const map = new Map<number, LyricLine[]>();
    for (const line of sheet.sheetData.lyrics ?? []) {
      const existing = map.get(line.sectionIndex) ?? [];
      map.set(line.sectionIndex, [...existing, line]);
    }
    return map;
  }, [sheet.sheetData.lyrics]);

  return (
    <div className="sheet-viewer space-y-2">
      {/* 코드 다이어그램 그리드 */}
      <section aria-label="코드 다이어그램">
        <ChordGrid
          chords={sheet.sheetData.chords}
          instrument={instrument}
          difficulty={difficulty}
          playingChord={playingChord}
          onChordClick={onChordClick}
        />
      </section>

      {/* 악보 섹션들 */}
      <div className="sheet-sections space-y-8">
        {sheet.sheetData.sections.map((section) => {
          const isCurrent = currentSectionIndex === section.index;
          const sectionLyrics = lyricsBySection().get(section.index) ?? [];

          return (
            <section
              key={section.index}
              ref={(el) => {
                if (el) sectionRefs.current.set(section.index, el);
              }}
              className={`sheet-section ${isCurrent ? 'active-section' : ''}`}
              aria-label={section.label}
            >
              {/* 섹션 헤더 */}
              <div className="flex items-center justify-between mb-3">
                <h3
                  className={`font-semibold text-lg font-serif ${
                    isCurrent ? 'text-primary-600' : 'text-gray-700'
                  }`}
                >
                  [{section.label}]
                </h3>
                {onSectionClick && (
                  <button
                    type="button"
                    onClick={() => handleSectionClick(section)}
                    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-500 transition-colors px-2 py-1 rounded hover:bg-primary-50"
                    aria-label={`${section.label} 구간 재생`}
                  >
                    <PlayIcon className="w-4 h-4" />
                    재생
                  </button>
                )}
              </div>

              {/* 마디 내용 */}
              <div className="space-y-3">
                {/* 코드 라인 */}
                {renderMeasureChords(section, instrument, difficulty, convertChord, isCurrent, onChordClick)}

                {/* 가사 (있는 경우) */}
                {sectionLyrics.length > 0 && (
                  <LyricsDisplay
                    lines={sectionLyrics}
                    showPronunciation={showPronunciation}
                    currentTick={isCurrent ? currentTick : undefined}
                    onLineClick={onSectionClick ? handleLineClick : undefined}
                  />
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// 마디별 코드 렌더링 헬퍼
function renderMeasureChords(
  section: SheetSection,
  instrument: Instrument,
  difficulty: Difficulty,
  convertChord: (chord: string) => string,
  isActive: boolean,
  onChordClick?: (chord: string) => void,
) {
  if (!section.measures || section.measures.length === 0) return null;

  // 코드 배열 추출
  const chordTokens = section.measures.flatMap((measure) =>
    measure.beats
      .filter((beat) => beat.chord)
      .map((beat) => ({
        chord: beat.chord!,
        lyric: beat.lyric,
        position: beat.position,
      })),
  );

  if (chordTokens.length === 0) return null;

  return (
    <ChordLine
      tokens={chordTokens}
      instrument={instrument}
      difficulty={difficulty}
      showPronunciation={false}
      isHighlighted={isActive}
      onChordClick={onChordClick}
    />
  );
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
        clipRule="evenodd"
      />
    </svg>
  );
}
