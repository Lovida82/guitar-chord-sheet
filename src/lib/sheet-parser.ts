/**
 * 악보 파싱 로직 (Sheet Parser)
 *
 * 외부 API(Chordify 등)에서 받은 원시 데이터를
 * 내부 SheetData 스키마로 정규화하는 유틸리티.
 *
 * 지원 입력 형식:
 * - ChordifyAPIResponse
 * - 텍스트 기반 코드 악보 (Ultimate Guitar 형식)
 * - 수동 입력 JSON
 */

import type {
  SheetData,
  SheetSection,
  Measure,
  Beat,
  LyricLine,
  SheetRow,
  SheetSummary,
  SheetDetail,
  Difficulty,
  Instrument,
  SheetSource,
} from '@/types/database';

// ====== Chordify API 응답 타입 (예상 구조) ======

export interface ChordifyBeat {
  time: number;        // 초 단위 타임스탬프
  chord: string | null;
  confidence: number;
}

export interface ChordifySection {
  label: string;
  startTime: number;
  endTime: number;
  beats: ChordifyBeat[];
}

export interface ChordifyAPIResponse {
  title?: string;
  artist?: string;
  bpm?: number;
  key?: string;
  timeSignature?: string;
  sections?: ChordifySection[];
  lyrics?: string[];
  midiUrl?: string;
}

// ====== 텍스트 악보 파서 ======

/**
 * 텍스트 기반 코드 악보에서 코드 배열 추출
 * 예: "C  Am  F  G" → ["C", "Am", "F", "G"]
 */
export function parseChordLine(line: string): string[] {
  // 일반적인 코드 패턴 (예: Am7, F#m, G/B, Cmaj7)
  const CHORD_PATTERN = /\b([A-G][b#]?(?:m|maj|sus|add|dim|aug)?[0-9]?(?:\/[A-G][b#]?)?)\b/g;
  const matches = line.match(CHORD_PATTERN) ?? [];
  return [...new Set(matches)]; // 중복 제거
}

/**
 * 코드 악보 텍스트를 파싱하여 구조화된 섹션 데이터 생성
 */
export function parseTextSheet(text: string): Partial<SheetData> {
  const lines = text.split('\n');
  const sections: SheetSection[] = [];
  const allChords = new Set<string>();
  const lyrics: LyricLine[] = [];

  let currentSectionLabel = 'Intro';
  let currentSectionIndex = 0;
  let measureIndex = 0;
  let tickCounter = 0;
  const TICKS_PER_MEASURE = 480;

  const currentMeasures: Measure[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // 섹션 레이블 감지 (예: [Verse], [Chorus], [Bridge])
    const sectionMatch = trimmed.match(/^\[(.+?)\]$/);
    if (sectionMatch) {
      // 이전 섹션 저장
      if (currentMeasures.length > 0) {
        sections.push({
          index: currentSectionIndex,
          label: currentSectionLabel,
          measures: [...currentMeasures],
          startTick: tickCounter - currentMeasures.length * TICKS_PER_MEASURE,
          endTick: tickCounter,
        });
        currentSectionIndex++;
        currentMeasures.length = 0;
      }
      currentSectionLabel = sectionMatch[1];
      continue;
    }

    // 코드 라인 감지 (가사 라인보다 공백 간격이 많음)
    const chords = parseChordLine(trimmed);
    if (chords.length > 0) {
      const beats: Beat[] = chords.map((chord, i) => {
        allChords.add(chord);
        return {
          position: tickCounter + i * Math.floor(TICKS_PER_MEASURE / chords.length),
          chord,
        };
      });

      currentMeasures.push({ index: measureIndex, beats });
      measureIndex++;
      tickCounter += TICKS_PER_MEASURE;
    } else if (trimmed.length > 0) {
      // 가사 라인
      lyrics.push({
        sectionIndex: currentSectionIndex,
        text: trimmed,
      });
    }
  }

  // 마지막 섹션 저장
  if (currentMeasures.length > 0) {
    sections.push({
      index: currentSectionIndex,
      label: currentSectionLabel,
      measures: [...currentMeasures],
      startTick: tickCounter - currentMeasures.length * TICKS_PER_MEASURE,
      endTick: tickCounter,
    });
  }

  return {
    sections,
    chords: [...allChords],
    lyrics: lyrics.length > 0 ? lyrics : undefined,
  };
}

// ====== Chordify API 응답 정규화 ======

/**
 * 초 단위 타임스탬프를 MIDI tick으로 변환
 */
function secondsToTick(seconds: number, bpm: number): number {
  const beatsPerSecond = bpm / 60;
  const ticksPerBeat = 480; // 표준 MIDI PPQ
  return Math.round(seconds * beatsPerSecond * ticksPerBeat);
}

/**
 * Chordify API 응답을 내부 SheetData 형식으로 정규화
 */
export function normalizeChordifyResponse(
  response: ChordifyAPIResponse,
  bpm: number = 120
): SheetData {
  const allChords = new Set<string>();
  const sections: SheetSection[] = [];
  const lyrics: LyricLine[] = [];

  const sourceSections = response.sections ?? [];

  for (let i = 0; i < sourceSections.length; i++) {
    const section = sourceSections[i];
    const measures: Measure[] = [];
    let currentMeasureBeats: Beat[] = [];
    let measureIndex = 0;
    const BEATS_PER_MEASURE = 4;

    for (let j = 0; j < section.beats.length; j++) {
      const beat = section.beats[j];
      if (beat.chord) {
        allChords.add(beat.chord);
        currentMeasureBeats.push({
          position: secondsToTick(beat.time, bpm),
          chord: beat.chord,
        });
      }

      // 4박자마다 마디 구분
      if (currentMeasureBeats.length >= BEATS_PER_MEASURE || j === section.beats.length - 1) {
        if (currentMeasureBeats.length > 0) {
          measures.push({ index: measureIndex, beats: currentMeasureBeats });
          measureIndex++;
          currentMeasureBeats = [];
        }
      }
    }

    sections.push({
      index: i,
      label: section.label || `Section ${i + 1}`,
      measures,
      startTick: secondsToTick(section.startTime, bpm),
      endTick: secondsToTick(section.endTime, bpm),
    });
  }

  // 가사 처리
  if (response.lyrics) {
    response.lyrics.forEach((lyric, i) => {
      lyrics.push({
        sectionIndex: Math.min(i, sections.length - 1),
        text: lyric,
      });
    });
  }

  return {
    sections,
    chords: [...allChords],
    lyrics: lyrics.length > 0 ? lyrics : undefined,
  };
}

// ====== DB Row → API 응답 변환 ======

/**
 * SheetRow를 SheetSummary API 응답으로 변환
 */
export function rowToSheetSummary(row: SheetRow, cached = true): SheetSummary {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    key: row.key ?? '',
    bpm: row.bpm ?? 0,
    difficulty: (row.difficulty as Difficulty) ?? 'intermediate',
    source: row.source,
    instrument: (row.instrument as Instrument) ?? 'guitar',
    cached,
  };
}

/**
 * SheetRow를 SheetDetail API 응답으로 변환
 */
export function rowToSheetDetail(row: SheetRow, cached = true): SheetDetail {
  return {
    ...rowToSheetSummary(row, cached),
    timeSignature: row.time_signature ?? '4/4',
    sourceUrl: row.source_url ?? undefined,
    sheetData: row.sheet_data,
    midiUrl: row.midi_url ?? undefined,
    cachedAt: row.cached_at,
    expiresAt: row.expires_at ?? undefined,
    playCount: row.play_count,
  };
}

/**
 * 악보 데이터에서 고유 코드 배열 추출 (중복 제거, 정렬)
 */
export function extractUniqueChords(sheetData: SheetData): string[] {
  const chords = new Set<string>(sheetData.chords);
  for (const section of sheetData.sections) {
    for (const measure of section.measures) {
      for (const beat of measure.beats) {
        if (beat.chord) chords.add(beat.chord);
      }
    }
  }
  return [...chords].sort();
}

/**
 * 기본 SheetData 생성 (빈 악보)
 */
export function createEmptySheetData(): SheetData {
  return {
    sections: [
      {
        index: 0,
        label: 'Verse 1',
        measures: [],
        startTick: 0,
        endTick: 0,
      },
    ],
    chords: [],
    lyrics: [],
  };
}

/**
 * 수동 생성용 SheetRow Insert 데이터 생성 헬퍼
 */
export function createSheetInsert(params: {
  title: string;
  artist: string;
  source: SheetSource;
  sourceUrl?: string;
  key?: string;
  bpm?: number;
  timeSignature?: string;
  difficulty?: Difficulty;
  instrument?: Instrument;
  sheetData: SheetData;
  midiUrl?: string;
}) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7일 후 만료

  return {
    title: params.title,
    artist: params.artist,
    source: params.source,
    source_url: params.sourceUrl ?? null,
    key: params.key ?? null,
    bpm: params.bpm != null ? Math.round(params.bpm) : null,
    time_signature: params.timeSignature ?? '4/4',
    difficulty: params.difficulty ?? 'intermediate',
    instrument: params.instrument ?? 'guitar',
    sheet_data: params.sheetData,
    midi_url: params.midiUrl ?? null,
    expires_at: expiresAt.toISOString(),
  };
}

/**
 * 검색어 sanitize (XSS 방지, 길이 제한)
 */
export function sanitizeSearchQuery(query: string): string {
  return query
    .trim()
    .slice(0, 200)
    .replace(/[<>&'"]/g, '') // HTML 특수문자 제거
    .replace(/[%_\\]/g, (c) => `\\${c}`) // ISS-006 수정: ILIKE 와일드카드 이스케이프
    .replace(/\s+/g, ' ');  // 연속 공백 단일화
}
