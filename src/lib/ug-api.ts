/**
 * Ultimate Guitar 웹 스크래퍼
 *
 * UG 웹사이트의 .js-store data-content JSON을 파싱합니다.
 * - 검색: ultimate-guitar.com/search.php (HTML 파싱)
 * - 탭 상세: tabs.ultimate-guitar.com HTML 파싱 (js-store JSON)
 *
 * ⚠ 비공식 스크래퍼입니다. Ultimate Guitar ToS를 준수하여 사용하세요.
 *   개인/학습 목적 외 상업적 사용은 금지됩니다.
 */

import * as cheerio from 'cheerio';
import type { SheetData, SheetSection, Measure, Beat, LyricLine } from '@/types/database';

// ── 타입 정의 ────────────────────────────────────────────

interface UGTab {
  id: number;
  song_name: string;
  artist_name: string;
  type: string;
  rating: number;
  votes: number;
  url?: string;
  tab_url?: string;
  tonality_name?: string;
  bpm?: number;
}

export interface UGSheetResult {
  songName: string;
  artistName: string;
  key: string;
  bpm: number | null;
  tabUrl: string;
  rating: number;
  votes: number;
  sheetData: SheetData;
}

// ── 상수 ────────────────────────────────────────────────

const UG_SEARCH_BASE = 'https://www.ultimate-guitar.com/search.php';
const TIMEOUT_SEARCH = 8000;
const TIMEOUT_TAB    = 10000;
const MAX_TAB_FETCH  = 3; // 병렬 상세 조회 최대 수

const UG_WEB_HEADERS: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Referer': 'https://www.ultimate-guitar.com/',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'same-origin',
  'Upgrade-Insecure-Requests': '1',
};

// ── js-store JSON 파싱 헬퍼 ───────────────────────────────

function parseJsStore(html: string): Record<string, unknown> | null {
  const $ = cheerio.load(html);
  const rawContent = $('.js-store').attr('data-content');
  if (!rawContent) return null;
  try {
    return JSON.parse(rawContent) as Record<string, unknown>;
  } catch {
    return null;
  }
}

// ── 1. 검색 (웹 페이지 파싱) ─────────────────────────────

export async function searchUGTabs(query: string): Promise<UGTab[]> {
  const url = new URL(UG_SEARCH_BASE);
  url.searchParams.set('search_type', 'title');
  url.searchParams.set('value', query);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_SEARCH);

  try {
    const res = await fetch(url.toString(), {
      headers: UG_WEB_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`UG search HTTP ${res.status}`);

    const html = await res.text();
    const data = parseJsStore(html);
    if (!data) throw new Error('UG search: js-store not found');

    const results = (
      (data?.store as Record<string, unknown>)
        ?.page as Record<string, unknown>
    )?.data as Record<string, unknown>;

    const tabs = (results?.results as UGTab[] | undefined) ?? [];

    // Chords 타입 우선, 동일 타입이면 votes 내림차순
    return [...tabs]
      .filter((t) => t.tab_url && (t.type === 'Chords' || t.type === 'Tabs'))
      .sort((a, b) => {
        const aChord = a.type === 'Chords' ? 1 : 0;
        const bChord = b.type === 'Chords' ? 1 : 0;
        if (aChord !== bChord) return bChord - aChord;
        return (b.votes ?? 0) - (a.votes ?? 0);
      });
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// ── 2. 탭 상세 페이지 스크래핑 ──────────────────────────

export async function fetchUGTabContent(tabUrl: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_TAB);

  try {
    const res = await fetch(tabUrl, {
      headers: UG_WEB_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return null;

    const html = await res.text();
    const data = parseJsStore(html);

    if (!data) {
      console.warn('[ug-api] js-store not found:', tabUrl);
      return null;
    }

    // store.page.data.tab_view.wiki_tab.content
    const wikiTab = (
      (
        (
          (data?.store as Record<string, unknown>)
            ?.page as Record<string, unknown>
        )?.data as Record<string, unknown>
      )?.tab_view as Record<string, unknown>
    )?.wiki_tab as Record<string, unknown> | undefined;

    return (wikiTab?.content as string | undefined) ?? null;
  } catch (err) {
    clearTimeout(timer);
    console.error('[ug-api] fetchUGTabContent error:', tabUrl, err);
    return null;
  }
}

// ── 3. UG 코드 콘텐츠 파싱 ──────────────────────────────
//
// UG 코드 탭 형식:
//   [Intro]
//   [ch]Am[/ch]  [ch]F[/ch]  [ch]C[/ch]  [ch]G[/ch]
//
//   [Verse 1]
//   [ch]Am[/ch]             [ch]F[/ch]
//   Some lyrics here
//   [ch]C[/ch]              [ch]G[/ch]
//   More lyrics here

export function parseUGContent(content: string): Partial<SheetData> {
  const cleaned = content
    .replace(/\[tab\]/gi, '')
    .replace(/\[\/tab\]/gi, '')
    .replace(/\r\n/g, '\n')
    .trim();

  const lines = cleaned.split('\n');
  const sections: SheetSection[] = [];
  const allChords = new Set<string>();
  const lyrics: LyricLine[] = [];

  let currentLabel = 'Verse 1';
  let sectionIndex = 0;
  let measureIndex = 0;
  let tickCounter = 0;
  const TICKS_PER_MEASURE = 480;
  const currentMeasures: Measure[] = [];

  const CHORD_RE = /\[ch\]([^\[]+?)\[\/ch\]/g;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // 이 라인의 코드 추출
    const chords: string[] = [];
    let m: RegExpExecArray | null;
    CHORD_RE.lastIndex = 0;
    while ((m = CHORD_RE.exec(trimmed)) !== null) {
      const chord = m[1]?.trim();
      if (chord) chords.push(chord);
    }

    // 섹션 레이블 감지 ([Verse 1], [Chorus] 등 — 코드 태그 없는 것)
    const isSection = /^\[([A-Za-z0-9 _\-#'!?,.]+)\]$/.test(trimmed) && chords.length === 0;
    if (isSection) {
      const label = trimmed.slice(1, -1);
      if (currentMeasures.length > 0) {
        sections.push({
          index: sectionIndex,
          label: currentLabel,
          measures: [...currentMeasures],
          startTick: tickCounter - currentMeasures.length * TICKS_PER_MEASURE,
          endTick: tickCounter,
        });
        sectionIndex++;
        currentMeasures.length = 0;
      }
      currentLabel = label;
      continue;
    }

    if (chords.length > 0) {
      // 코드 라인 → Measure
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
    } else {
      // 가사 라인
      const lyricText = trimmed.replace(/\[ch\][^\[]*\[\/ch\]/g, '').trim();
      if (lyricText) {
        lyrics.push({ sectionIndex, text: lyricText });
      }
    }
  }

  // 마지막 섹션 저장
  if (currentMeasures.length > 0) {
    sections.push({
      index: sectionIndex,
      label: currentLabel,
      measures: [...currentMeasures],
      startTick: tickCounter - currentMeasures.length * TICKS_PER_MEASURE,
      endTick: tickCounter,
    });
  }

  return {
    sections,
    chords: [...allChords].sort(),
    lyrics: lyrics.length > 0 ? lyrics : undefined,
  };
}

// ── 4. 전체 파이프라인: 검색 → 상세 → SheetData ──────────

export async function fetchUGSheets(query: string): Promise<UGSheetResult[]> {
  const tabs = await searchUGTabs(query);
  if (tabs.length === 0) return [];

  // 상위 N개만 병렬 상세 조회
  const topTabs = tabs.slice(0, MAX_TAB_FETCH);

  const settled = await Promise.allSettled(
    topTabs.map(async (tab): Promise<UGSheetResult | null> => {
      const tabUrl = tab.url ?? tab.tab_url ?? '';
      if (!tabUrl) return null;

      const content = await fetchUGTabContent(tabUrl);
      if (!content) return null;

      const parsed = parseUGContent(content);
      if (!parsed.sections || parsed.sections.length === 0) return null;

      const sheetData: SheetData = {
        sections: parsed.sections,
        chords: parsed.chords ?? [],
        lyrics: parsed.lyrics,
      };

      return {
        songName: tab.song_name,
        artistName: tab.artist_name,
        key: tab.tonality_name ?? '',
        bpm: tab.bpm ?? null,
        tabUrl,
        rating: tab.rating ?? 0,
        votes: tab.votes ?? 0,
        sheetData,
      };
    })
  );

  return settled
    .filter((r): r is PromiseFulfilledResult<UGSheetResult | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((r): r is UGSheetResult => r !== null);
}
