/**
 * 코드 난이도 변환 로직 (Chord Difficulty Simplifier)
 *
 * - Easy(beginner): 바레코드를 개방현 대체 코드로 변환
 * - Medium(intermediate): 확장 코드를 기본형으로 단순화
 * - Hard(advanced): 원본 코드 그대로 사용
 *
 * 대체 사전: 30개 이상 코드 구현
 */

import type { Difficulty } from '@/types/database';

type DifficultyMap = Record<Difficulty, string>;

/**
 * 코드 대체 사전
 * 형식: { '원본코드': { beginner: '쉬운코드', intermediate: '중간코드', advanced: '원본코드' } }
 *
 * beginner: 바레코드 → 개방현 코드 또는 분수 코드 대체
 * intermediate: 확장 코드 → 기본 3화음 또는 7화음 대체
 * advanced: 원본 그대로
 */
export const CHORD_SUBSTITUTION_MAP: Record<string, DifficultyMap> = {
  // ====== 바레코드 → 개방현 대체 (beginner) ======

  // F 관련 (가장 흔한 바레코드)
  F: { beginner: 'Fmaj7', intermediate: 'F', advanced: 'F' },
  Fm: { beginner: 'Em', intermediate: 'Fm', advanced: 'Fm' }, // ISS-002 수정: 단조→장조 오류. Em(개방 단조)으로 대체
  F7: { beginner: 'Fmaj7', intermediate: 'F7', advanced: 'F7' },
  Fmaj7: { beginner: 'Fmaj7', intermediate: 'Fmaj7', advanced: 'Fmaj7' },

  // B 관련
  B: { beginner: 'Bsus2', intermediate: 'B', advanced: 'B' },
  Bm: { beginner: 'Bm7', intermediate: 'Bm', advanced: 'Bm' },
  B7: { beginner: 'Bm7', intermediate: 'B7', advanced: 'B7' },
  Bm7: { beginner: 'Em', intermediate: 'Bm7', advanced: 'Bm7' },
  Bmaj7: { beginner: 'Bsus2', intermediate: 'Bmaj7', advanced: 'Bmaj7' },

  // F# / G♭ 관련
  'F#': { beginner: 'F#m7', intermediate: 'F#', advanced: 'F#' },
  'F#m': { beginner: 'F#m7', intermediate: 'F#m', advanced: 'F#m' },
  'F#7': { beginner: 'F#m7', intermediate: 'F#7', advanced: 'F#7' },
  'F#m7': { beginner: 'A', intermediate: 'F#m7', advanced: 'F#m7' },
  'F#maj7': { beginner: 'F#m7', intermediate: 'F#maj7', advanced: 'F#maj7' },
  Gb: { beginner: 'F#m7', intermediate: 'Gb', advanced: 'Gb' },
  Gbm: { beginner: 'F#m7', intermediate: 'Gbm', advanced: 'Gbm' },

  // C# / D♭ 관련
  'C#': { beginner: 'Cadd9', intermediate: 'C#', advanced: 'C#' },
  'C#m': { beginner: 'C#m7', intermediate: 'C#m', advanced: 'C#m' },
  'C#7': { beginner: 'C#m7', intermediate: 'C#7', advanced: 'C#7' },
  'C#m7': { beginner: 'A', intermediate: 'C#m7', advanced: 'C#m7' },
  Db: { beginner: 'Cadd9', intermediate: 'Db', advanced: 'Db' },
  Dbm: { beginner: 'C#m7', intermediate: 'Dbm', advanced: 'Dbm' },

  // G# / A♭ 관련
  'G#': { beginner: 'G#m7', intermediate: 'G#', advanced: 'G#' },
  'G#m': { beginner: 'G#m7', intermediate: 'G#m', advanced: 'G#m' },
  'G#m7': { beginner: 'Em', intermediate: 'G#m7', advanced: 'G#m7' },
  Ab: { beginner: 'G#m7', intermediate: 'Ab', advanced: 'Ab' },
  Abm: { beginner: 'G#m7', intermediate: 'Abm', advanced: 'Abm' },

  // A# / B♭ 관련
  'A#': { beginner: 'Am', intermediate: 'A#', advanced: 'A#' },
  'A#m': { beginner: 'Am', intermediate: 'A#m', advanced: 'A#m' },
  Bb: { beginner: 'Am', intermediate: 'Bb', advanced: 'Bb' },
  Bbm: { beginner: 'Am', intermediate: 'Bbm', advanced: 'Bbm' },
  Bb7: { beginner: 'Am7', intermediate: 'Bb7', advanced: 'Bb7' },
  Bbmaj7: { beginner: 'Am7', intermediate: 'Bbmaj7', advanced: 'Bbmaj7' },

  // D# / E♭ 관련
  'D#': { beginner: 'Dm', intermediate: 'D#', advanced: 'D#' },
  'D#m': { beginner: 'Dm', intermediate: 'D#m', advanced: 'D#m' },
  Eb: { beginner: 'Dm', intermediate: 'Eb', advanced: 'Eb' },
  Ebm: { beginner: 'Dm', intermediate: 'Ebm', advanced: 'Ebm' },
  Ebmaj7: { beginner: 'Dm7', intermediate: 'Ebmaj7', advanced: 'Ebmaj7' },

  // ====== 확장 코드 단순화 (intermediate) ======

  // C 관련
  Cmaj7: { beginner: 'C', intermediate: 'Cmaj7', advanced: 'Cmaj7' },
  Cadd9: { beginner: 'C', intermediate: 'Cadd9', advanced: 'Cadd9' },
  C7: { beginner: 'C', intermediate: 'C7', advanced: 'C7' },
  Cm: { beginner: 'Am', intermediate: 'Cm', advanced: 'Cm' },
  Cm7: { beginner: 'Am7', intermediate: 'Cm7', advanced: 'Cm7' },
  Csus2: { beginner: 'C', intermediate: 'Csus2', advanced: 'Csus2' },
  Csus4: { beginner: 'C', intermediate: 'Csus4', advanced: 'Csus4' },

  // D 관련
  Dmaj7: { beginner: 'D', intermediate: 'Dmaj7', advanced: 'Dmaj7' },
  Dadd9: { beginner: 'D', intermediate: 'Dadd9', advanced: 'Dadd9' },
  D7: { beginner: 'D', intermediate: 'D7', advanced: 'D7' },
  Dm: { beginner: 'Dm', intermediate: 'Dm', advanced: 'Dm' },
  Dm7: { beginner: 'Dm', intermediate: 'Dm7', advanced: 'Dm7' },
  Dsus2: { beginner: 'D', intermediate: 'Dsus2', advanced: 'Dsus2' },
  Dsus4: { beginner: 'D', intermediate: 'Dsus4', advanced: 'Dsus4' },

  // E 관련
  Emaj7: { beginner: 'E', intermediate: 'Emaj7', advanced: 'Emaj7' },
  E7: { beginner: 'E7', intermediate: 'E7', advanced: 'E7' },
  Em7: { beginner: 'Em', intermediate: 'Em7', advanced: 'Em7' },
  Esus4: { beginner: 'E', intermediate: 'Esus4', advanced: 'Esus4' },

  // G 관련
  Gmaj7: { beginner: 'G', intermediate: 'Gmaj7', advanced: 'Gmaj7' },
  Gadd9: { beginner: 'G', intermediate: 'Gadd9', advanced: 'Gadd9' },
  G7: { beginner: 'G', intermediate: 'G7', advanced: 'G7' },
  Gsus2: { beginner: 'G', intermediate: 'Gsus2', advanced: 'Gsus2' },
  Gsus4: { beginner: 'G', intermediate: 'Gsus4', advanced: 'Gsus4' },

  // A 관련
  Amaj7: { beginner: 'A', intermediate: 'Amaj7', advanced: 'Amaj7' },
  Aadd9: { beginner: 'A', intermediate: 'Aadd9', advanced: 'Aadd9' },
  A7: { beginner: 'A7', intermediate: 'A7', advanced: 'A7' },
  Am7: { beginner: 'Am', intermediate: 'Am7', advanced: 'Am7' },
  Asus2: { beginner: 'A', intermediate: 'Asus2', advanced: 'Asus2' },
  Asus4: { beginner: 'A', intermediate: 'Asus4', advanced: 'Asus4' },

  // ====== 분수(슬래쉬) 코드 ======
  'G/B': { beginner: 'G', intermediate: 'G/B', advanced: 'G/B' },
  'D/F#': { beginner: 'D', intermediate: 'D/F#', advanced: 'D/F#' },
  'C/E': { beginner: 'C', intermediate: 'C/E', advanced: 'C/E' },
  'Am/G': { beginner: 'Am', intermediate: 'Am/G', advanced: 'Am/G' },
  'F/A': { beginner: 'Fmaj7', intermediate: 'F/A', advanced: 'F/A' },
  'Em/G': { beginner: 'Em', intermediate: 'Em/G', advanced: 'Em/G' },

  // ====== dim / aug 코드 ======
  Bdim: { beginner: 'Bm', intermediate: 'Bdim', advanced: 'Bdim' },
  Cdim: { beginner: 'Cm', intermediate: 'Cdim', advanced: 'Cdim' },
  Ddim: { beginner: 'Dm', intermediate: 'Ddim', advanced: 'Ddim' },
  Edim: { beginner: 'Em', intermediate: 'Edim', advanced: 'Edim' },
  Fdim: { beginner: 'Fm', intermediate: 'Fdim', advanced: 'Fdim' },
  Caug: { beginner: 'C', intermediate: 'Caug', advanced: 'Caug' },
  Gaug: { beginner: 'G', intermediate: 'Gaug', advanced: 'Gaug' },
};

/**
 * 코드 대체 사전에 없는 코드의 fallback 규칙
 * 코드명 패턴 분석으로 기본형을 추론
 */
function getFallbackSubstitution(chord: string, difficulty: Difficulty): string {
  if (difficulty === 'advanced') return chord;

  // maj7 → 기본 메이저
  if (chord.endsWith('maj7')) {
    const root = chord.replace('maj7', '');
    if (difficulty === 'beginner') return root;
    return chord;
  }

  // m7 → m (beginner)
  if (chord.endsWith('m7') && !chord.endsWith('maj7')) {
    const root = chord.replace('m7', 'm');
    if (difficulty === 'beginner') return root;
    return chord;
  }

  // add9 → 기본형
  if (chord.includes('add9')) {
    if (difficulty === 'beginner') return chord.replace('add9', '');
    return chord;
  }

  // sus → 기본형
  if (chord.includes('sus')) {
    if (difficulty === 'beginner') return chord.replace(/sus[24]/, '');
    return chord;
  }

  // dim → m
  if (chord.endsWith('dim')) {
    if (difficulty === 'beginner') return chord.replace('dim', 'm');
    return chord;
  }

  // aug → 기본형
  if (chord.endsWith('aug')) {
    if (difficulty === 'beginner') return chord.replace('aug', '');
    return chord;
  }

  return chord;
}

export interface ChordConversionResult {
  original: string;
  converted: string;
  changed: boolean;
}

/**
 * 단일 코드를 난이도에 맞게 변환
 */
export function simplifyChord(chord: string, difficulty: Difficulty): ChordConversionResult {
  const substitution = CHORD_SUBSTITUTION_MAP[chord];

  let converted: string;
  if (substitution) {
    converted = substitution[difficulty];
  } else {
    converted = getFallbackSubstitution(chord, difficulty);
  }

  return {
    original: chord,
    converted,
    changed: converted !== chord,
  };
}

/**
 * 코드 배열 전체를 난이도에 맞게 변환
 */
export function simplifyChords(
  chords: string[],
  difficulty: Difficulty
): ChordConversionResult[] {
  return chords.map((chord) => simplifyChord(chord, difficulty));
}

/**
 * 대체 가능한 코드인지 확인
 */
export function hasSubstitution(chord: string, difficulty: Difficulty): boolean {
  const substitution = CHORD_SUBSTITUTION_MAP[chord];
  if (!substitution) return false;
  return substitution[difficulty] !== chord;
}

/**
 * 악보 전체에서 변환 영향받는 코드 개수 반환
 */
export function countAffectedChords(chords: string[], difficulty: Difficulty): number {
  return chords.filter((chord) => hasSubstitution(chord, difficulty)).length;
}

/**
 * 지원하는 모든 코드 목록 반환
 */
export function getSupportedChords(): string[] {
  return Object.keys(CHORD_SUBSTITUTION_MAP);
}
