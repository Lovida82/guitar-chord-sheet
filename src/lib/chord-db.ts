/**
 * 기타/우쿨렐레 코드 데이터베이스 (손가락 포지션 포함)
 *
 * 핑거링 데이터 형식:
 * - frets: 각 현의 프렛 번호 배열 (-1: 뮤트, 0: 개방현)
 *   기타: [6현, 5현, 4현, 3현, 2현, 1현] (저음→고음)
 *   우쿨렐레: [4현, 3현, 2현, 1현] (G, C, E, A)
 * - fingers: 각 현에 사용하는 손가락 번호 (0: 개방/미사용, 1~4: 검·중·약·소)
 * - barres: 바레 포지션
 * - baseFret: 시작 프렛 (1이면 1프렛부터)
 */

import type { ChordFingering } from '@/types/database';

// 기타 코드 데이터베이스
const GUITAR_CHORDS: Record<string, ChordFingering> = {
  // ====== 기본 개방 코드 ======
  C: {
    chordName: 'C',
    instrument: 'guitar',
    frets: [-1, 3, 2, 0, 1, 0],
    fingers: [0, 3, 2, 0, 1, 0],
  },
  D: {
    chordName: 'D',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 3, 2],
    fingers: [0, 0, 0, 1, 3, 2],
  },
  E: {
    chordName: 'E',
    instrument: 'guitar',
    frets: [0, 2, 2, 1, 0, 0],
    fingers: [0, 2, 3, 1, 0, 0],
  },
  F: {
    chordName: 'F',
    instrument: 'guitar',
    frets: [1, 1, 2, 3, 3, 1],
    fingers: [1, 1, 2, 4, 3, 1],
    barres: [{ fret: 1, fromString: 1, toString: 6 }],
  },
  G: {
    chordName: 'G',
    instrument: 'guitar',
    frets: [3, 2, 0, 0, 0, 3],
    fingers: [2, 1, 0, 0, 0, 3],
  },
  A: {
    chordName: 'A',
    instrument: 'guitar',
    frets: [-1, 0, 2, 2, 2, 0],
    fingers: [0, 0, 1, 2, 3, 0],
  },
  B: {
    chordName: 'B',
    instrument: 'guitar',
    frets: [-1, 2, 4, 4, 4, 2],
    fingers: [0, 1, 3, 3, 3, 1],
    barres: [{ fret: 2, fromString: 1, toString: 5 }],
    baseFret: 2,
  },

  // ====== 마이너 코드 ======
  Am: {
    chordName: 'Am',
    instrument: 'guitar',
    frets: [-1, 0, 2, 2, 1, 0],
    fingers: [0, 0, 2, 3, 1, 0],
  },
  Dm: {
    chordName: 'Dm',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 3, 1],
    fingers: [0, 0, 0, 2, 3, 1],
  },
  Em: {
    chordName: 'Em',
    instrument: 'guitar',
    frets: [0, 2, 2, 0, 0, 0],
    fingers: [0, 2, 3, 0, 0, 0],
  },
  Fm: {
    chordName: 'Fm',
    instrument: 'guitar',
    frets: [1, 1, 1, 3, 3, 1],
    fingers: [1, 1, 1, 4, 3, 1],
    barres: [{ fret: 1, fromString: 1, toString: 6 }],
  },
  Gm: {
    chordName: 'Gm',
    instrument: 'guitar',
    frets: [3, 5, 5, 3, 3, 3],
    fingers: [1, 3, 4, 1, 1, 1],
    barres: [{ fret: 3, fromString: 1, toString: 6 }],
    baseFret: 3,
  },
  Bm: {
    chordName: 'Bm',
    instrument: 'guitar',
    frets: [-1, 2, 4, 4, 3, 2],
    fingers: [0, 1, 3, 4, 2, 1],
    barres: [{ fret: 2, fromString: 1, toString: 5 }],
    baseFret: 2,
  },
  'C#m': {
    chordName: 'C#m',
    instrument: 'guitar',
    frets: [-1, 4, 6, 6, 5, 4],
    fingers: [0, 1, 3, 4, 2, 1],
    barres: [{ fret: 4, fromString: 1, toString: 5 }],
    baseFret: 4,
  },
  'F#m': {
    chordName: 'F#m',
    instrument: 'guitar',
    frets: [2, 4, 4, 2, 2, 2],
    fingers: [1, 3, 4, 1, 1, 1],
    barres: [{ fret: 2, fromString: 1, toString: 6 }],
    baseFret: 2,
  },
  'G#m': {
    chordName: 'G#m',
    instrument: 'guitar',
    frets: [4, 6, 6, 4, 4, 4],
    fingers: [1, 3, 4, 1, 1, 1],
    barres: [{ fret: 4, fromString: 1, toString: 6 }],
    baseFret: 4,
  },

  // ====== 세븐스 코드 ======
  C7: {
    chordName: 'C7',
    instrument: 'guitar',
    frets: [-1, 3, 2, 3, 1, 0],
    fingers: [0, 3, 2, 4, 1, 0],
  },
  D7: {
    chordName: 'D7',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 1, 2],
    fingers: [0, 0, 0, 3, 1, 2],
  },
  E7: {
    chordName: 'E7',
    instrument: 'guitar',
    frets: [0, 2, 0, 1, 0, 0],
    fingers: [0, 2, 0, 1, 0, 0],
  },
  G7: {
    chordName: 'G7',
    instrument: 'guitar',
    frets: [3, 2, 0, 0, 0, 1],
    fingers: [3, 2, 0, 0, 0, 1],
  },
  A7: {
    chordName: 'A7',
    instrument: 'guitar',
    frets: [-1, 0, 2, 0, 2, 0],
    fingers: [0, 0, 2, 0, 3, 0],
  },
  B7: {
    chordName: 'B7',
    instrument: 'guitar',
    frets: [-1, 2, 1, 2, 0, 2],
    fingers: [0, 2, 1, 3, 0, 4],
  },
  Am7: {
    chordName: 'Am7',
    instrument: 'guitar',
    frets: [-1, 0, 2, 0, 1, 0],
    fingers: [0, 0, 2, 0, 1, 0],
  },
  Dm7: {
    chordName: 'Dm7',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 1, 1],
    fingers: [0, 0, 0, 3, 1, 1],
    barres: [{ fret: 1, fromString: 1, toString: 2 }],
  },
  Em7: {
    chordName: 'Em7',
    instrument: 'guitar',
    frets: [0, 2, 2, 0, 3, 0],
    fingers: [0, 2, 3, 0, 4, 0],
  },
  Bm7: {
    chordName: 'Bm7',
    instrument: 'guitar',
    frets: [-1, 2, 0, 2, 0, 2],
    fingers: [0, 2, 0, 3, 0, 4],
    baseFret: 2,
  },
  'F#m7': {
    chordName: 'F#m7',
    instrument: 'guitar',
    frets: [2, 4, 2, 2, 2, 2],
    fingers: [1, 3, 1, 1, 1, 1],
    barres: [{ fret: 2, fromString: 1, toString: 6 }],
    baseFret: 2,
  },
  'C#m7': {
    chordName: 'C#m7',
    instrument: 'guitar',
    frets: [-1, 4, 4, 4, 4, 4],
    fingers: [0, 1, 1, 1, 1, 1],
    barres: [{ fret: 4, fromString: 1, toString: 5 }],
    baseFret: 4,
  },

  // ====== メジャーセブンス (maj7) ======
  Cmaj7: {
    chordName: 'Cmaj7',
    instrument: 'guitar',
    frets: [-1, 3, 2, 0, 0, 0],
    fingers: [0, 3, 2, 0, 0, 0],
  },
  Dmaj7: {
    chordName: 'Dmaj7',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 2, 2],
    fingers: [0, 0, 0, 1, 2, 3],
  },
  Emaj7: {
    chordName: 'Emaj7',
    instrument: 'guitar',
    frets: [0, 2, 1, 1, 0, 0],
    fingers: [0, 3, 1, 2, 0, 0],
  },
  Fmaj7: {
    chordName: 'Fmaj7',
    instrument: 'guitar',
    frets: [-1, -1, 3, 2, 1, 0],
    fingers: [0, 0, 3, 2, 1, 0],
  },
  Gmaj7: {
    chordName: 'Gmaj7',
    instrument: 'guitar',
    frets: [3, 2, 0, 0, 0, 2],
    fingers: [3, 2, 0, 0, 0, 1],
  },
  Amaj7: {
    chordName: 'Amaj7',
    instrument: 'guitar',
    frets: [-1, 0, 2, 1, 2, 0],
    fingers: [0, 0, 3, 1, 4, 0],
  },
  Bmaj7: {
    chordName: 'Bmaj7',
    instrument: 'guitar',
    frets: [-1, 2, 4, 3, 4, 2],
    fingers: [0, 1, 3, 2, 4, 1],
    baseFret: 2,
  },

  // ====== sus2 / sus4 ======
  Csus2: {
    chordName: 'Csus2',
    instrument: 'guitar',
    frets: [-1, 3, 0, 0, 1, 0],
    fingers: [0, 3, 0, 0, 1, 0],
  },
  Dsus2: {
    chordName: 'Dsus2',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 3, 0],
    fingers: [0, 0, 0, 1, 3, 0],
  },
  Gsus2: {
    chordName: 'Gsus2',
    instrument: 'guitar',
    frets: [3, 0, 0, 0, 3, 3],
    fingers: [2, 0, 0, 0, 3, 4],
  },
  Asus2: {
    chordName: 'Asus2',
    instrument: 'guitar',
    frets: [-1, 0, 2, 2, 0, 0],
    fingers: [0, 0, 1, 2, 0, 0],
  },
  Dsus4: {
    chordName: 'Dsus4',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 3, 3],
    fingers: [0, 0, 0, 1, 3, 4],
  },
  Asus4: {
    chordName: 'Asus4',
    instrument: 'guitar',
    frets: [-1, 0, 2, 2, 3, 0],
    fingers: [0, 0, 1, 2, 3, 0],
  },
  Esus4: {
    chordName: 'Esus4',
    instrument: 'guitar',
    frets: [0, 2, 2, 2, 0, 0],
    fingers: [0, 2, 3, 4, 0, 0],
  },

  // ====== add9 ======
  Cadd9: {
    chordName: 'Cadd9',
    instrument: 'guitar',
    frets: [-1, 3, 2, 0, 3, 0],
    fingers: [0, 2, 1, 0, 3, 0],
  },
  Dadd9: {
    chordName: 'Dadd9',
    instrument: 'guitar',
    frets: [-1, -1, 0, 2, 3, 0],
    fingers: [0, 0, 0, 1, 3, 0],
  },
  Gadd9: {
    chordName: 'Gadd9',
    instrument: 'guitar',
    frets: [3, 2, 0, 2, 3, 3],
    fingers: [2, 1, 0, 4, 3, 3],
  },
  Aadd9: {
    chordName: 'Aadd9',
    instrument: 'guitar',
    frets: [-1, 0, 2, 2, 2, 2],
    fingers: [0, 0, 1, 1, 1, 1],
    barres: [{ fret: 2, fromString: 1, toString: 4 }],
  },

  // ====== 분수 코드 (Slash Chords) ======
  'G/B': {
    chordName: 'G/B',
    instrument: 'guitar',
    frets: [-1, 2, 0, 0, 3, 3],
    fingers: [0, 1, 0, 0, 3, 4],
  },
  'D/F#': {
    chordName: 'D/F#',
    instrument: 'guitar',
    frets: [2, -1, 0, 2, 3, 2],
    fingers: [1, 0, 0, 2, 4, 3],
  },
  'C/E': {
    chordName: 'C/E',
    instrument: 'guitar',
    frets: [0, 3, 2, 0, 1, 0],
    fingers: [0, 3, 2, 0, 1, 0],
  },
  'Am/G': {
    chordName: 'Am/G',
    instrument: 'guitar',
    frets: [3, 0, 2, 2, 1, 0],
    fingers: [3, 0, 2, 3, 1, 0],
  },
  'F/A': {
    chordName: 'F/A',
    instrument: 'guitar',
    frets: [-1, 0, 3, 2, 1, 1],
    fingers: [0, 0, 4, 3, 1, 2],
    barres: [{ fret: 1, fromString: 1, toString: 2 }],
  },
};

// 우쿨렐레 코드 데이터베이스 (G-C-E-A 튜닝)
const UKULELE_CHORDS: Record<string, ChordFingering> = {
  // ====== 기본 메이저 코드 ======
  C: {
    chordName: 'C',
    instrument: 'ukulele',
    frets: [0, 0, 0, 3],
    fingers: [0, 0, 0, 3],
  },
  D: {
    chordName: 'D',
    instrument: 'ukulele',
    frets: [2, 2, 2, 0],
    fingers: [1, 2, 3, 0],
  },
  E: {
    chordName: 'E',
    instrument: 'ukulele',
    frets: [4, 4, 4, 2],
    fingers: [2, 3, 4, 1],
    barres: [{ fret: 2, fromString: 4, toString: 4 }],
    baseFret: 2,
  },
  F: {
    chordName: 'F',
    instrument: 'ukulele',
    frets: [2, 0, 1, 0],
    fingers: [2, 0, 1, 0],
  },
  G: {
    chordName: 'G',
    instrument: 'ukulele',
    frets: [0, 2, 3, 2],
    fingers: [0, 1, 3, 2],
  },
  A: {
    chordName: 'A',
    instrument: 'ukulele',
    frets: [2, 1, 0, 0],
    fingers: [2, 1, 0, 0],
  },
  B: {
    chordName: 'B',
    instrument: 'ukulele',
    frets: [4, 3, 2, 2],
    fingers: [4, 3, 1, 2],
    barres: [{ fret: 2, fromString: 1, toString: 2 }],
    baseFret: 2,
  },

  // ====== 마이너 코드 ======
  Am: {
    chordName: 'Am',
    instrument: 'ukulele',
    frets: [2, 0, 0, 0],
    fingers: [1, 0, 0, 0],
  },
  Dm: {
    chordName: 'Dm',
    instrument: 'ukulele',
    frets: [2, 2, 1, 0],
    fingers: [3, 2, 1, 0],
  },
  Em: {
    chordName: 'Em',
    instrument: 'ukulele',
    frets: [0, 4, 3, 2],
    fingers: [0, 4, 3, 2],
    baseFret: 2,
  },
  Fm: {
    chordName: 'Fm',
    instrument: 'ukulele',
    frets: [1, 0, 1, 3],
    fingers: [1, 0, 2, 4],
  },
  Gm: {
    chordName: 'Gm',
    instrument: 'ukulele',
    frets: [0, 2, 3, 1],
    fingers: [0, 2, 3, 1],
  },
  Bm: {
    chordName: 'Bm',
    instrument: 'ukulele',
    frets: [4, 2, 2, 2],
    fingers: [4, 1, 2, 3],
    barres: [{ fret: 2, fromString: 1, toString: 3 }],
    baseFret: 2,
  },
  'C#m': {
    chordName: 'C#m',
    instrument: 'ukulele',
    frets: [1, 1, 0, 4],
    fingers: [1, 2, 0, 4],
    baseFret: 4,
  },
  'F#m': {
    chordName: 'F#m',
    instrument: 'ukulele',
    frets: [2, 1, 2, 0],
    fingers: [2, 1, 3, 0],
  },

  // ====== 세븐스 코드 ======
  C7: {
    chordName: 'C7',
    instrument: 'ukulele',
    frets: [0, 0, 0, 1],
    fingers: [0, 0, 0, 1],
  },
  D7: {
    chordName: 'D7',
    instrument: 'ukulele',
    frets: [2, 2, 2, 3],
    fingers: [1, 2, 3, 4],
  },
  E7: {
    chordName: 'E7',
    instrument: 'ukulele',
    frets: [1, 2, 0, 2],
    fingers: [1, 3, 0, 2],
  },
  G7: {
    chordName: 'G7',
    instrument: 'ukulele',
    frets: [0, 2, 1, 2],
    fingers: [0, 3, 1, 2],
  },
  A7: {
    chordName: 'A7',
    instrument: 'ukulele',
    frets: [0, 1, 0, 0],
    fingers: [0, 1, 0, 0],
  },
  Am7: {
    chordName: 'Am7',
    instrument: 'ukulele',
    frets: [0, 0, 0, 0],
    fingers: [0, 0, 0, 0],
  },
  Dm7: {
    chordName: 'Dm7',
    instrument: 'ukulele',
    frets: [2, 2, 1, 3],
    fingers: [2, 3, 1, 4],
  },
  Em7: {
    chordName: 'Em7',
    instrument: 'ukulele',
    frets: [0, 2, 0, 2],
    fingers: [0, 2, 0, 3],
  },
  Bm7: {
    chordName: 'Bm7',
    instrument: 'ukulele',
    frets: [2, 2, 2, 2],
    fingers: [1, 2, 3, 4],
    barres: [{ fret: 2, fromString: 1, toString: 4 }],
    baseFret: 2,
  },

  // ====== メジャーセブンス ======
  Cmaj7: {
    chordName: 'Cmaj7',
    instrument: 'ukulele',
    frets: [0, 0, 0, 2],
    fingers: [0, 0, 0, 1],
  },
  Dmaj7: {
    chordName: 'Dmaj7',
    instrument: 'ukulele',
    frets: [2, 2, 2, 4],
    fingers: [1, 2, 3, 4],
  },
  Fmaj7: {
    chordName: 'Fmaj7',
    instrument: 'ukulele',
    frets: [2, 4, 1, 0],
    fingers: [2, 4, 1, 0],
  },
  Gmaj7: {
    chordName: 'Gmaj7',
    instrument: 'ukulele',
    frets: [0, 2, 2, 2],
    fingers: [0, 1, 2, 3],
  },
  Amaj7: {
    chordName: 'Amaj7',
    instrument: 'ukulele',
    frets: [1, 1, 0, 0],
    fingers: [1, 2, 0, 0],
  },
};

type InstrumentType = 'guitar' | 'ukulele';

const CHORD_DB: Record<InstrumentType, Record<string, ChordFingering>> = {
  guitar: GUITAR_CHORDS,
  ukulele: UKULELE_CHORDS,
};

/**
 * 특정 코드의 핑거링 데이터 조회
 */
export function getChordFingering(
  chordName: string,
  instrument: InstrumentType
): ChordFingering | null {
  const db = CHORD_DB[instrument];
  return db[chordName] ?? null;
}

/**
 * 코드 배열의 핑거링 데이터 일괄 조회
 * Record<chordName, ChordFingering> 형식으로 반환
 */
export function getChordFingerings(
  chordNames: string[],
  instrument: InstrumentType
): Record<string, ChordFingering> {
  const result: Record<string, ChordFingering> = {};
  const uniqueChords = [...new Set(chordNames)];

  for (const chordName of uniqueChords) {
    const fingering = getChordFingering(chordName, instrument);
    if (fingering) {
      result[chordName] = fingering;
    }
  }

  return result;
}

/**
 * 지원하는 코드 목록 반환
 */
export function getSupportedChordNames(instrument: InstrumentType): string[] {
  return Object.keys(CHORD_DB[instrument]);
}

/**
 * 코드가 지원되는지 확인
 */
export function isChordSupported(chordName: string, instrument: InstrumentType): boolean {
  return chordName in CHORD_DB[instrument];
}

export { GUITAR_CHORDS, UKULELE_CHORDS };
