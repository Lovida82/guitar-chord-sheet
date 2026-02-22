/**
 * Chordu.com 스크래퍼
 *
 * chordu.com의 __NEXT_DATA__에서 실제 코드 데이터를 추출합니다.
 * YouTube 기반 코드 데이터라 정확도가 높습니다.
 *
 * 동작 흐름:
 * 1. /search?q=... → tracks 목록에서 best match 선택
 * 2. /{link} → __NEXT_DATA__._initialStoreState.chordObject 파싱
 * 3. ChordifyAPIResponse 형태로 변환
 */

import https from 'https';
import type { ChordifyAPIResponse } from '@/lib/sheet-parser';

const CHORDU_HOST = 'chordu.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// ── HTTP GET ─────────────────────────────────────────────

function encodePath(path: string): string {
  // 비-ASCII 문자(한국어 등)를 퍼센트 인코딩
  return path.split('').map((c) =>
    /[^\x00-\x7F]/.test(c) ? encodeURIComponent(c) : c
  ).join('');
}

function httpsGet(
  hostname: string,
  path: string,
  timeoutMs = 15000,
): Promise<string> {
  const safePath = encodePath(path);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname,
        path: safePath,
        method: 'GET',
        headers: {
          'User-Agent': UA,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      },
      (res) => {
        // 리다이렉트 처리
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          const loc = res.headers.location;
          const url = new URL(loc.startsWith('http') ? loc : `https://${hostname}${loc}`);
          res.resume();
          httpsGet(url.hostname, url.pathname + url.search, timeoutMs)
            .then(resolve)
            .catch(reject);
          return;
        }
        if (res.statusCode && res.statusCode >= 400) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        res.on('error', reject);
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
    req.on('error', reject);
    req.end();
  });
}

// ── __NEXT_DATA__ 파싱 ────────────────────────────────────

function extractNextData(html: string): Record<string, unknown> | null {
  const m = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/
  );
  if (!m) return null;
  try {
    return JSON.parse(m[1]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

// ── chordu 검색 결과 타입 ─────────────────────────────────

interface ChorduTrack {
  trackId: string;
  trackName: string;
  link?: string;
  simplechords?: string[];
}

// ── 검색 ─────────────────────────────────────────────────

async function searchChordu(query: string): Promise<ChorduTrack[]> {
  const path = `/search?q=${encodeURIComponent(query)}`;
  const html = await httpsGet(CHORDU_HOST, path);
  const data = extractNextData(html);
  if (!data) return [];

  const pageData = (
    (data.props as Record<string, unknown>)?.pageProps as Record<string, unknown>
  )?._pageData as Record<string, unknown> | undefined;

  const tracks = pageData?.tracks;
  if (!Array.isArray(tracks)) return [];
  return tracks as ChorduTrack[];
}

// ── 상세 페이지에서 코드 추출 ─────────────────────────────

interface ChorduDetail {
  title: string;
  artist: string;
  key: string;
  bpm: number;
  chordObject: Record<string, string>; // beatIndex → chordName
}

async function fetchChorduDetail(link: string): Promise<ChorduDetail | null> {
  const path = `/${link}`;
  const html = await httpsGet(CHORDU_HOST, path);
  const data = extractNextData(html);
  if (!data) return null;

  const store = (
    (data.props as Record<string, unknown>)?.pageProps as Record<string, unknown>
  )?._initialStoreState as Record<string, unknown> | undefined;

  if (!store) return null;

  const chordObject = store.chordObject as Record<string, string> | undefined;
  if (!chordObject || Object.keys(chordObject).length === 0) return null;

  // title: mt 필드 (파이프 앞 부분만)
  const rawTitle = String(store.mt ?? '');
  const title = rawTitle.split('|')[0].trim();

  // artist: ma 필드
  const rawArtist = String(store.ma ?? '');
  const artist = rawArtist || 'Unknown Artist';

  return {
    title,
    artist,
    key: String(store.originalTrackKey ?? store.trackKey ?? ''),
    bpm: Number(store.originalBpm ?? store.trackBpm ?? 120),
    chordObject,
  };
}

// ── 특정 박자(beat)에서의 코드 찾기 ──────────────────────

function getChordAtBeat(
  sortedBeats: Array<{ idx: number; chord: string }>,
  beat: number,
): string | null {
  let chord: string | null = null;
  for (const b of sortedBeats) {
    if (b.idx <= beat) chord = b.chord;
    else break;
  }
  return chord;
}

// ── chordObject → ChordifyAPIResponse 변환 (시간 기반) ────

function convertToAPIResponse(detail: ChorduDetail): ChordifyAPIResponse {
  const { title, artist, key, bpm, chordObject } = detail;
  const secPerBeat = 60 / bpm;

  // beat index 순서대로 정렬
  const sortedBeats = Object.entries(chordObject)
    .map(([idx, chord]) => ({ idx: Number(idx), chord }))
    .sort((a, b) => a.idx - b.idx);

  if (sortedBeats.length === 0) {
    return { title, artist, key, bpm, timeSignature: '4/4', sections: [] };
  }

  // "N" (무음) 코드 제거
  const validBeats = sortedBeats.filter((b) => b.chord !== 'N' && b.chord !== '');
  if (validBeats.length === 0) {
    return { title, artist, key, bpm, timeSignature: '4/4', sections: [] };
  }

  const firstBeat = validBeats[0].idx;
  const lastBeat = validBeats[validBeats.length - 1].idx;
  const totalBeats = lastBeat + 16;

  // 목표 섹션 수 9개가 되도록 동적 BEATS_PER_SECTION 계산
  const TARGET_SECTIONS = 9;
  const BEATS_PER_SECTION = Math.max(16, Math.ceil(totalBeats / TARGET_SECTIONS));
  // 섹션 레이블 순서
  const SECTION_SEQUENCE = [
    'Intro', 'Verse', 'Pre-Chorus', 'Chorus',
    'Verse', 'Chorus', 'Bridge', 'Outro',
  ];
  const REPEAT_SEQUENCE = ['Verse', 'Chorus'];

  const sections = [];
  let sectionIdx = 0;

  for (let beatStart = firstBeat; beatStart < totalBeats; beatStart += BEATS_PER_SECTION) {
    const beatEnd = beatStart + BEATS_PER_SECTION;
    const startTime = Math.round(beatStart * secPerBeat * 10) / 10;
    const endTime = Math.round(beatEnd * secPerBeat * 10) / 10;

    // 섹션 안에서 4박자 간격으로 코드 샘플링 (4개 = 4마디 각 1코드)
    const beats: Array<{ time: number; chord: string; confidence: number }> = [];
    for (let b = beatStart; b < beatEnd; b += 4) {
      const chord = getChordAtBeat(validBeats, b);
      if (chord && chord !== 'N') {
        beats.push({
          time: Math.round(b * secPerBeat * 10) / 10,
          chord,
          confidence: 0.9,
        });
      }
    }

    if (beats.length === 0) {
      sectionIdx++;
      continue;
    }

    // 레이블 결정
    const label =
      sectionIdx < SECTION_SEQUENCE.length
        ? SECTION_SEQUENCE[sectionIdx]
        : REPEAT_SEQUENCE[(sectionIdx - SECTION_SEQUENCE.length) % REPEAT_SEQUENCE.length];

    sections.push({ label, startTime, endTime, beats });
    sectionIdx++;
  }

  return { title, artist, key, bpm, timeSignature: '4/4', sections };
}

// ── 데이터 품질 체크 ──────────────────────────────────────

/** chordObject가 충분한 데이터를 포함하는지 확인 */
function isQualityData(chordObject: Record<string, string>): boolean {
  const entries = Object.keys(chordObject).length;
  if (entries < 20) {
    console.warn(`[chordu] Low quality: only ${entries} chord entries`);
    return false;
  }
  return true;
}

// ── 쿼리 매칭 점수 ────────────────────────────────────────

function matchScore(trackName: string, query: string): number {
  const tn = trackName.toLowerCase();
  const q = query.toLowerCase();
  const words = q.split(/\s+/).filter((w) => w.length >= 2);
  return words.filter((w) => tn.includes(w)).length / (words.length || 1);
}

// ── 메인 함수 ─────────────────────────────────────────────

export async function fetchChorduChords(
  query: string,
): Promise<ChordifyAPIResponse | null> {
  console.info(`[chordu] Searching for: "${query}"`);

  let tracks: ChorduTrack[];
  try {
    tracks = await searchChordu(query);
  } catch (err) {
    console.warn('[chordu] Search failed:', (err as Error).message);
    return null;
  }

  if (tracks.length === 0) {
    console.warn('[chordu] No results found');
    return null;
  }

  // 쿼리와 가장 잘 매칭되는 트랙 선택 (link가 있는 것만)
  const candidates = tracks.filter((t) => t.link);
  if (candidates.length === 0) {
    console.warn('[chordu] No tracks with detail link');
    return null;
  }

  const best = candidates
    .map((t) => ({ track: t, score: matchScore(t.trackName, query) }))
    .sort((a, b) => b.score - a.score)[0];

  // 최소 매칭 점수 임계값: 쿼리 단어의 50% 이상 매칭 필요
  const MIN_SCORE = 0.5;
  if (best.score < MIN_SCORE) {
    console.warn(`[chordu] Best match score too low (${best.score.toFixed(2)} < ${MIN_SCORE}), skipping`);
    return null;
  }

  console.info(
    `[chordu] Best match: "${best.track.trackName}" (score: ${best.score.toFixed(2)})`
  );

  // 상세 페이지에서 코드 가져오기
  let detail: ChorduDetail | null;
  try {
    detail = await fetchChorduDetail(best.track.link!);
  } catch (err) {
    console.warn('[chordu] Detail fetch failed:', (err as Error).message);
    return null;
  }

  if (!detail) {
    console.warn('[chordu] Could not extract chord data from detail page');
    return null;
  }

  // 품질 체크: 데이터가 너무 적으면 null 반환 (AI fallback으로)
  if (!isQualityData(detail.chordObject)) {
    console.warn('[chordu] Insufficient chord data, falling back to AI');
    return null;
  }

  console.info(
    `[chordu] Got chords for "${detail.title}" by "${detail.artist}" (key: ${detail.key}, bpm: ${detail.bpm}, entries: ${Object.keys(detail.chordObject).length})`
  );

  return convertToAPIResponse(detail);
}

/** chordu가 가능한 환경인지 확인 (항상 가능) */
export function isChorduAvailable(): boolean {
  return true;
}
