'use client';

import { useState } from 'react';
import type { Difficulty } from '@/types/database';
import type { Instrument } from '@/hooks/useSearch';
import ChordDiagram from '@/components/chord/ChordDiagram';
import { useChordConverter } from '@/hooks/useChordConverter';

interface ChordToken {
  chord?: string;
  lyric?: string;
  position: number;
}

interface ChordLineProps {
  tokens: ChordToken[];
  instrument: Instrument;
  difficulty: Difficulty;
  showPronunciation: boolean;
  lyricPronunciation?: string;
  isHighlighted?: boolean;
  onChordClick?: (chord: string) => void;
}

export default function ChordLine({
  tokens,
  instrument,
  difficulty,
  showPronunciation,
  lyricPronunciation: _lyricPronunciation,
  isHighlighted = false,
  onChordClick,
}: ChordLineProps) {
  const chordNames = tokens.filter((t) => t.chord).map((t) => t.chord!);
  const { convertChord } = useChordConverter(chordNames, difficulty);
  const [hoveredChord, setHoveredChord] = useState<string | null>(null);

  if (tokens.length === 0) return null;

  // 코드만 있는 줄 (가사 없음)
  const hasOnlyChords = tokens.every((t) => !t.lyric || !t.lyric.trim());
  if (hasOnlyChords) {
    return (
      <div className="chord-only-line flex flex-wrap gap-x-4 gap-y-1 min-h-7 items-center">
        {tokens.map((token, idx) => {
          if (!token.chord) return null;
          const converted = convertChord(token.chord);
          const isSubstituted = converted !== token.chord;
          return (
            <ChordToken
              key={idx}
              chord={converted}
              originalChord={isSubstituted ? token.chord : undefined}
              instrument={instrument}
              difficulty={difficulty}
              isSubstituted={isSubstituted}
              isHovered={hoveredChord === converted}
              onMouseEnter={() => setHoveredChord(converted)}
              onMouseLeave={() => setHoveredChord(null)}
              onClick={() => onChordClick?.(converted)}
            />
          );
        })}
      </div>
    );
  }

  // 코드+가사 인라인 표시
  return (
    <div
      className={`chord-lyric-line flex flex-wrap gap-x-4 gap-y-0 ${
        isHighlighted ? 'rounded bg-primary-50 px-2 -mx-2' : ''
      }`}
    >
      {tokens.map((token, idx) => {
        if (!token.lyric && !token.chord) return null;

        const converted = token.chord ? convertChord(token.chord) : undefined;
        const isSubstituted = converted !== undefined && converted !== token.chord;

        return (
          <div key={idx} className="flex flex-col items-start">
            {/* 코드 라인 */}
            <div className="chord-name min-h-6 text-primary-600 text-sm font-semibold leading-6">
              {converted ? (
                <button
                  type="button"
                  className={`hover:text-primary-700 transition-colors relative group ${
                    isSubstituted ? 'text-orange-500' : ''
                  }`}
                  onClick={() => onChordClick?.(converted)}
                  onMouseEnter={() => setHoveredChord(converted)}
                  onMouseLeave={() => setHoveredChord(null)}
                  aria-label={`${converted} 코드`}
                  title={isSubstituted ? `원본: ${token.chord}` : undefined}
                >
                  {converted}
                  {isSubstituted && (
                    <span className="ml-0.5 text-xs text-orange-400" aria-hidden="true">
                      *
                    </span>
                  )}

                  {/* 호버 시 미니 다이어그램 팝업 */}
                  {hoveredChord === converted && (
                    <div
                      className="absolute bottom-full left-0 z-20 bg-white rounded-lg shadow-lg border border-gray-200 p-2 pointer-events-none"
                      style={{ transform: 'translateY(-4px)' }}
                    >
                      <ChordDiagram
                        chordName={converted}
                        instrument={instrument}
                        difficulty={difficulty}
                        size="sm"
                        showLabel
                        isSubstituted={isSubstituted}
                        originalChord={isSubstituted ? token.chord : undefined}
                      />
                    </div>
                  )}
                </button>
              ) : (
                <span className="opacity-0 select-none">-</span>
              )}
            </div>

            {/* 가사 라인 */}
            {token.lyric && (
              <div className="text-gray-900 text-base leading-7" lang="ja">
                {token.lyric}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── 코드 토큰 (호버 팝업 포함) ───────────────────────────
interface ChordTokenProps {
  chord: string;
  originalChord?: string;
  instrument: Instrument;
  difficulty: Difficulty;
  isSubstituted: boolean;
  isHovered: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClick: () => void;
}

function ChordToken({
  chord,
  originalChord,
  instrument,
  difficulty,
  isSubstituted,
  isHovered,
  onMouseEnter,
  onMouseLeave,
  onClick,
}: ChordTokenProps) {
  return (
    <div className="relative">
      <button
        type="button"
        className={`chord-name font-semibold text-lg transition-colors px-1 rounded ${
          isSubstituted
            ? 'text-orange-500 hover:text-orange-600'
            : 'text-primary-600 hover:text-primary-700'
        }`}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onClick={onClick}
        title={isSubstituted ? `원본: ${originalChord}` : undefined}
        aria-label={`${chord} 코드${isSubstituted ? ` (원본: ${originalChord})` : ''}`}
      >
        {chord}
        {isSubstituted && (
          <span className="ml-0.5 text-xs text-orange-400" aria-hidden="true">*</span>
        )}
      </button>

      {/* 호버 미니 다이어그램 */}
      {isHovered && (
        <div
          className="absolute bottom-full left-0 z-20 bg-white rounded-lg shadow-xl border border-gray-200 p-2 pointer-events-none"
          style={{ transform: 'translateY(-4px)' }}
        >
          <ChordDiagram
            chordName={chord}
            instrument={instrument}
            difficulty={difficulty}
            size="sm"
            showLabel={false}
            isSubstituted={isSubstituted}
            originalChord={originalChord}
          />
        </div>
      )}
    </div>
  );
}
