'use client';

import { useMemo, useCallback } from 'react';
import type { Difficulty } from '@/types/database';

// 코드 대체 사전 (초급/중급/고급)
const CHORD_SUBSTITUTION: Record<string, Record<Difficulty, string>> = {
  // 바레코드 → 개방코드
  F: { beginner: 'Fmaj7', intermediate: 'F', advanced: 'F' },
  Bm: { beginner: 'Bm7', intermediate: 'Bm', advanced: 'Bm' },
  'F#m': { beginner: 'F#m7', intermediate: 'F#m', advanced: 'F#m' },
  'C#m': { beginner: 'C#m7', intermediate: 'C#m', advanced: 'C#m' },
  Bb: { beginner: 'A#', intermediate: 'Bb', advanced: 'Bb' },
  'G#m': { beginner: 'G#m7', intermediate: 'G#m', advanced: 'G#m' },
  'A#m': { beginner: 'A#m7', intermediate: 'A#m', advanced: 'A#m' },
  Eb: { beginner: 'Cmaj7', intermediate: 'Eb', advanced: 'Eb' },
  Ab: { beginner: 'Abmaj7', intermediate: 'Ab', advanced: 'Ab' },
  Db: { beginner: 'Dbmaj7', intermediate: 'Db', advanced: 'Db' },
  Gb: { beginner: 'Gbmaj7', intermediate: 'Gb', advanced: 'Gb' },
  B: { beginner: 'Bm7', intermediate: 'B', advanced: 'B' },

  // 확장 코드 간소화 (중급에서 기본형으로)
  Fmaj9: { beginner: 'Fmaj7', intermediate: 'Fmaj7', advanced: 'Fmaj9' },
  Cmaj9: { beginner: 'Cmaj7', intermediate: 'Cmaj7', advanced: 'Cmaj9' },
  Gmaj9: { beginner: 'Gmaj7', intermediate: 'Gmaj7', advanced: 'Gmaj9' },
  Amaj9: { beginner: 'Amaj7', intermediate: 'Amaj7', advanced: 'Amaj9' },
  F9: { beginner: 'F7', intermediate: 'F7', advanced: 'F9' },
  G9: { beginner: 'G7', intermediate: 'G7', advanced: 'G9' },
  Am9: { beginner: 'Am7', intermediate: 'Am7', advanced: 'Am9' },
  Dm9: { beginner: 'Dm7', intermediate: 'Dm7', advanced: 'Dm9' },
  Em9: { beginner: 'Em7', intermediate: 'Em7', advanced: 'Em9' },

  // 11th / 13th 코드
  Cmaj11: { beginner: 'Cmaj7', intermediate: 'Cmaj9', advanced: 'Cmaj11' },
  Fmaj13: { beginner: 'Fmaj7', intermediate: 'Fmaj9', advanced: 'Fmaj13' },

  // dim / aug
  Bdim: { beginner: 'Bm7', intermediate: 'Bdim', advanced: 'Bdim' },
  Gdim: { beginner: 'Gm7', intermediate: 'Gdim', advanced: 'Gdim' },
  Caug: { beginner: 'C', intermediate: 'Caug', advanced: 'Caug' },
  Gaug: { beginner: 'G', intermediate: 'Gaug', advanced: 'Gaug' },
};

export interface ChordSubstitution {
  original: string;
  converted: string;
  changed: boolean;
}

interface UseChordConverterResult {
  convertChord: (chordName: string) => string;
  getSubstitutions: (chords: string[]) => ChordSubstitution[];
  substitutedChords: { original: string; substitute: string; count: number }[];
}

export function useChordConverter(
  usedChords: string[],
  difficulty: Difficulty,
): UseChordConverterResult {
  const convertChord = useCallback(
    (chordName: string): string => {
      const sub = CHORD_SUBSTITUTION[chordName];
      if (!sub) return chordName;
      return sub[difficulty];
    },
    [difficulty],
  );

  const getSubstitutions = useCallback(
    (chords: string[]): ChordSubstitution[] => {
      return chords.map((chord) => {
        const converted = convertChord(chord);
        return { original: chord, converted, changed: converted !== chord };
      });
    },
    [convertChord],
  );

  // 현재 악보에서 대체된 코드 목록 (그룹별 count 포함)
  const substitutedChords = useMemo(() => {
    const countMap = new Map<string, { original: string; substitute: string; count: number }>();

    for (const chord of usedChords) {
      const converted = convertChord(chord);
      if (converted !== chord) {
        const key = `${chord}->${converted}`;
        const existing = countMap.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          countMap.set(key, { original: chord, substitute: converted, count: 1 });
        }
      }
    }

    return Array.from(countMap.values());
  }, [usedChords, convertChord]);

  return { convertChord, getSubstitutions, substitutedChords };
}
