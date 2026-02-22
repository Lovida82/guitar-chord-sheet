'use client';

import { useMemo } from 'react';
import type { Difficulty } from '@/types/database';
import type { Instrument } from '@/hooks/useSearch';
import ChordDiagram from './ChordDiagram';
import { useChordConverter } from '@/hooks/useChordConverter';

interface ChordGridProps {
  chords: string[];
  instrument: Instrument;
  difficulty: Difficulty;
  playingChord?: string;
  onChordClick?: (chordName: string) => void;
}

export default function ChordGrid({
  chords,
  instrument,
  difficulty,
  playingChord,
  onChordClick,
}: ChordGridProps) {
  const { convertChord } = useChordConverter(chords, difficulty);

  // 중복 제거한 원본 코드 목록
  const uniqueChords = useMemo(() => [...new Set(chords)], [chords]);

  if (uniqueChords.length === 0) {
    return null;
  }

  return (
    <div
      className="chord-scroll flex gap-3 pb-3 px-1"
      role="list"
      aria-label="이 곡에 사용된 코드 다이어그램"
    >
      {uniqueChords.map((chord) => {
        const converted = convertChord(chord);
        const isSubstituted = converted !== chord;
        const isPlaying = playingChord === chord || playingChord === converted;

        return (
          <div
            key={chord}
            role="listitem"
            className="flex-shrink-0"
          >
            <ChordDiagram
              chordName={converted}
              instrument={instrument}
              difficulty={difficulty}
              size="md"
              showLabel
              isSubstituted={isSubstituted}
              originalChord={isSubstituted ? chord : undefined}
              isPlaying={isPlaying}
              onClick={() => onChordClick?.(converted)}
            />
          </div>
        );
      })}
    </div>
  );
}
