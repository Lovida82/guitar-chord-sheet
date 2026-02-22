/**
 * SVG 코드 다이어그램 좌표 계산 유틸리티
 */

import type { ChordFingering } from '@/types/database';

export type DiagramSize = 'sm' | 'md' | 'lg';

export interface DiagramDimensions {
  svgWidth: number;
  svgHeight: number;
  paddingLeft: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  stringSpacing: number;
  fretSpacing: number;
  nutThickness: number;
  stringThickness: number;
  fingerRadius: number;
  openMuteRadius: number;
  fretCount: number;
  labelFontSize: number;
}

export interface StringInfo {
  x: number;
  label: string;
}

export interface FretLine {
  y: number;
  fretNumber: number; // 1-based fret number relative to baseFret
}

export interface FingerPosition {
  x: number;
  y: number;
  finger: number;
  stringIndex: number;
  fretIndex: number;
}

export interface OpenMuteInfo {
  x: number;
  isOpen: boolean;
  isMute: boolean;
}

export interface BarreInfo {
  x1: number;
  x2: number;
  y: number;
  fret: number;
}

export interface DiagramRenderData {
  dims: DiagramDimensions;
  strings: StringInfo[];
  frets: FretLine[];
  fingers: FingerPosition[];
  openMutes: OpenMuteInfo[];
  barres: BarreInfo[];
  hasNut: boolean;
  baseFretLabel: string | null;
  nutY: number;
  gridTop: number;
  gridBottom: number;
  gridLeft: number;
  gridRight: number;
}

// 악기별/크기별 기본 치수
const GUITAR_DIMS: Record<DiagramSize, Partial<DiagramDimensions>> = {
  sm: {
    svgWidth: 72,
    svgHeight: 90,
    paddingLeft: 10,
    paddingTop: 22,
    paddingRight: 10,
    paddingBottom: 16,
    stringSpacing: 9,
    fretSpacing: 12,
    fingerRadius: 6,
    openMuteRadius: 4,
    labelFontSize: 6,
  },
  md: {
    svgWidth: 100,
    svgHeight: 120,
    paddingLeft: 14,
    paddingTop: 26,
    paddingRight: 14,
    paddingBottom: 18,
    stringSpacing: 14,
    fretSpacing: 18,
    fingerRadius: 9,
    openMuteRadius: 5,
    labelFontSize: 7,
  },
  lg: {
    svgWidth: 150,
    svgHeight: 180,
    paddingLeft: 18,
    paddingTop: 34,
    paddingRight: 18,
    paddingBottom: 24,
    stringSpacing: 20,
    fretSpacing: 26,
    fingerRadius: 13,
    openMuteRadius: 7,
    labelFontSize: 9,
  },
};

const UKULELE_DIMS: Record<DiagramSize, Partial<DiagramDimensions>> = {
  sm: {
    svgWidth: 60,
    svgHeight: 85,
    paddingLeft: 10,
    paddingTop: 22,
    paddingRight: 10,
    paddingBottom: 16,
    stringSpacing: 11,
    fretSpacing: 12,
    fingerRadius: 6,
    openMuteRadius: 4,
    labelFontSize: 6,
  },
  md: {
    svgWidth: 80,
    svgHeight: 110,
    paddingLeft: 12,
    paddingTop: 26,
    paddingRight: 12,
    paddingBottom: 18,
    stringSpacing: 16,
    fretSpacing: 18,
    fingerRadius: 9,
    openMuteRadius: 5,
    labelFontSize: 7,
  },
  lg: {
    svgWidth: 120,
    svgHeight: 160,
    paddingLeft: 16,
    paddingTop: 34,
    paddingRight: 16,
    paddingBottom: 24,
    stringSpacing: 24,
    fretSpacing: 24,
    fingerRadius: 12,
    openMuteRadius: 7,
    labelFontSize: 9,
  },
};

const GUITAR_STRING_LABELS = ['E', 'A', 'D', 'G', 'B', 'e'];
const UKULELE_STRING_LABELS = ['G', 'C', 'E', 'A'];

function getDimensions(instrument: 'guitar' | 'ukulele', size: DiagramSize): DiagramDimensions {
  const base = instrument === 'guitar' ? GUITAR_DIMS[size] : UKULELE_DIMS[size];
  return {
    svgWidth: base.svgWidth ?? 100,
    svgHeight: base.svgHeight ?? 120,
    paddingLeft: base.paddingLeft ?? 14,
    paddingTop: base.paddingTop ?? 26,
    paddingRight: base.paddingRight ?? 14,
    paddingBottom: base.paddingBottom ?? 18,
    stringSpacing: base.stringSpacing ?? 14,
    fretSpacing: base.fretSpacing ?? 18,
    nutThickness: size === 'lg' ? 5 : size === 'md' ? 4 : 3,
    stringThickness: size === 'lg' ? 2 : 1.5,
    fingerRadius: base.fingerRadius ?? 9,
    openMuteRadius: base.openMuteRadius ?? 5,
    fretCount: 4,
    labelFontSize: base.labelFontSize ?? 7,
  };
}

/**
 * ChordFingering 데이터를 SVG 렌더링 데이터로 변환
 */
export function computeDiagramRenderData(
  fingering: ChordFingering,
  size: DiagramSize = 'md',
  isSubstituted = false,
): DiagramRenderData {
  const dims = getDimensions(fingering.instrument, size);
  const stringCount = fingering.instrument === 'guitar' ? 6 : 4;
  const labels = fingering.instrument === 'guitar' ? GUITAR_STRING_LABELS : UKULELE_STRING_LABELS;
  const baseFret = fingering.baseFret ?? 1;
  const hasNut = baseFret === 1;

  // 그리드 좌표
  const gridLeft = dims.paddingLeft;
  const gridRight = dims.svgWidth - dims.paddingRight;
  const gridTop = dims.paddingTop;
  const gridBottom = dims.svgHeight - dims.paddingBottom;

  const totalStringWidth = (stringCount - 1) * dims.stringSpacing;
  const startX = (dims.svgWidth - totalStringWidth) / 2;

  // 현 정보
  const strings: StringInfo[] = [];
  for (let i = 0; i < stringCount; i++) {
    strings.push({
      x: startX + i * dims.stringSpacing,
      label: labels[i],
    });
  }

  const nutY = gridTop;
  const firstFretY = nutY + (hasNut ? dims.nutThickness : 0);

  // 프렛 선
  const frets: FretLine[] = [];
  for (let f = 0; f <= dims.fretCount; f++) {
    frets.push({
      y: firstFretY + f * dims.fretSpacing,
      fretNumber: baseFret + f,
    });
  }

  // 개방현 / 뮤트 표시 (너트 위)
  const openMutes: OpenMuteInfo[] = [];
  for (let i = 0; i < stringCount; i++) {
    const fret = fingering.frets[i];
    openMutes.push({
      x: strings[i].x,
      isOpen: fret === 0,
      isMute: fret === -1,
    });
  }

  // 손가락 포지션
  const fingers: FingerPosition[] = [];
  for (let i = 0; i < stringCount; i++) {
    const fret = fingering.frets[i];
    const finger = fingering.fingers[i];
    if (fret > 0 && finger > 0) {
      const fretRelative = fret - baseFret; // 0-based relative to baseFret
      const y = firstFretY + fretRelative * dims.fretSpacing + dims.fretSpacing / 2;
      fingers.push({
        x: strings[i].x,
        y,
        finger,
        stringIndex: i,
        fretIndex: fretRelative,
      });
    }
  }

  // 바레 코드
  const barres: BarreInfo[] = [];
  if (fingering.barres) {
    for (const barre of fingering.barres) {
      const fretRelative = barre.fret - baseFret;
      const y = firstFretY + fretRelative * dims.fretSpacing + dims.fretSpacing / 2;
      // fromString/toString: 1-based string numbers (1=lowest pitch in chord DB)
      // chord-db에서 기타는 6현(E)=1, 우쿨렐레는 4현(G)=1 (인덱스 0부터)
      const x1 = strings[barre.fromString - 1]?.x ?? gridLeft;
      const x2 = strings[barre.toString - 1]?.x ?? gridRight;
      barres.push({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), y, fret: barre.fret });
    }
  }

  // 바레가 있는 포지션의 손가락 원은 제거 (바레로 표현)
  const barreFretsSet = new Set(barres.map((b) => b.fret - baseFret));
  const filteredFingers = fingers.filter((f) => !barreFretsSet.has(f.fretIndex));

  const baseFretLabel =
    !hasNut && baseFret > 1 ? `${baseFret}fr` : null;

  return {
    dims,
    strings,
    frets,
    fingers: isSubstituted
      ? filteredFingers.map((f) => ({ ...f, isSubstituted: true } as FingerPosition))
      : filteredFingers,
    openMutes,
    barres,
    hasNut,
    baseFretLabel,
    nutY,
    gridTop,
    gridBottom,
    gridLeft: strings[0]?.x ?? gridLeft,
    gridRight: strings[stringCount - 1]?.x ?? gridRight,
  };
}

/**
 * 별표(★/☆) 난이도 표시 문자열 생성
 */
export function getDifficultyStars(difficulty: 'beginner' | 'intermediate' | 'advanced'): string {
  switch (difficulty) {
    case 'beginner': return '★★☆☆☆';
    case 'intermediate': return '★★★☆☆';
    case 'advanced': return '★★★★☆';
  }
}

/**
 * 난이도 한국어 레이블
 */
export function getDifficultyLabel(difficulty: 'beginner' | 'intermediate' | 'advanced'): string {
  switch (difficulty) {
    case 'beginner': return '초급';
    case 'intermediate': return '중급';
    case 'advanced': return '고급';
  }
}

/**
 * 악기 한국어 레이블
 */
export function getInstrumentLabel(instrument: 'guitar' | 'ukulele' | 'both'): string {
  switch (instrument) {
    case 'guitar': return '기타';
    case 'ukulele': return '우쿨렐레';
    case 'both': return '기타/우쿨렐레';
  }
}

/**
 * 시간(초)를 MM:SS 형식으로 변환
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
