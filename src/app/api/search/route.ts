/**
 * GET /api/search
 * 악보 검색 엔드포인트
 *
 * 우선순위:
 * 1. Supabase `guitar_sheets` 캐시 조회
 * 2. 캐시 미스 → Chordify API (키가 설정된 경우)
 * 3. 로컬 song-db 매칭 (curated 18곡)
 * 4. Chordu.com 스크래핑 (실제 코드 데이터)
 * 5. AI 코드 생성 (OPENAI_API_KEY 또는 ANTHROPIC_API_KEY 설정 시)
 * 6. 최종 fallback → 쿼리 해시 기반 생성
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  rowToSheetSummary,
  sanitizeSearchQuery,
  normalizeChordifyResponse,
  createSheetInsert,
  type ChordifyAPIResponse,
} from '@/lib/sheet-parser';
import { searchSongDb } from '@/lib/song-db';
import { generateChordsWithAI, isAIAvailable } from '@/lib/ai-chord-generator';
import { fetchChorduChords } from '@/lib/chordu-scraper';
import type { SearchResponse, ErrorResponse, SheetSummary } from '@/types/database';

// ====== 요청 검증 스키마 (v2 - chordu+AI 지원) ======

const SearchQuerySchema = z.object({
  q: z.string().min(1, 'Search query is required').max(200),
  instrument: z.enum(['guitar', 'ukulele']).default('guitar'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// ====== Chordify API (키가 있을 때만) ======

async function fetchFromChordify(query: string): Promise<ChordifyAPIResponse[]> {
  const apiKey = process.env.CHORDIFY_API_KEY;
  const baseUrl = process.env.CHORDIFY_API_BASE_URL ?? 'https://api.chordify.net';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const url = new URL('/api/v1/search', baseUrl);
    url.searchParams.set('q', query);
    url.searchParams.set('limit', '10');

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: controller.signal,
    });

    clearTimeout(timer);
    if (!response.ok) throw new Error(`Chordify API error: ${response.status}`);

    const data = await response.json();
    return Array.isArray(data.results) ? data.results : [];
  } catch (error) {
    clearTimeout(timer);
    if ((error as Error).name === 'AbortError') throw new Error('EXTERNAL_API_TIMEOUT');
    throw error;
  }
}

// ====== Supabase 캐시 조회 ======

async function searchCache(
  query: string,
  page: number,
  limit: number
): Promise<{ results: SheetSummary[]; total: number }> {
  const supabase = createSupabaseAdminClient();
  const offset = (page - 1) * limit;

  const { data, error, count } = await supabase
    .from('guitar_sheets')
    .select('*', { count: 'exact' })
    .or(`title.ilike.%${query}%,artist.ilike.%${query}%`)
    .gt('expires_at', new Date().toISOString())
    .range(offset, offset + limit - 1)
    .order('play_count', { ascending: false });

  if (error) {
    console.error('[search] Cache query error:', error);
    return { results: [], total: 0 };
  }

  return {
    results: (data ?? []).map((row) => rowToSheetSummary(row, true)),
    total: count ?? 0,
  };
}

// ====== Chordify 결과 → Supabase 저장 ======

async function saveChordifyToCache(
  results: ChordifyAPIResponse[],
  instrument: 'guitar' | 'ukulele'
): Promise<SheetSummary[]> {
  const supabase = createSupabaseAdminClient();
  const saved: SheetSummary[] = [];

  for (const result of results) {
    if (!result.title || !result.artist) continue;
    try {
      const sheetData = normalizeChordifyResponse(result, result.bpm ?? 120);
      const insertData = createSheetInsert({
        title: result.title,
        artist: result.artist,
        source: 'chordify',
        key: result.key,
        bpm: result.bpm,
        timeSignature: result.timeSignature,
        difficulty: 'intermediate',
        instrument,
        sheetData,
        midiUrl: result.midiUrl,
      });

      const { data, error } = await supabase
        .from('guitar_sheets')
        .upsert(insertData, { onConflict: 'title,artist' })
        .select()
        .single();

      if (!error && data) saved.push(rowToSheetSummary(data, false));
    } catch (err) {
      console.error('[search] Chordify save error:', err);
    }
  }

  return saved;
}

// ====== Route Handler ======

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // 1. 파라미터 파싱 및 검증
    const { searchParams } = new URL(request.url);
    const parseResult = SearchQuerySchema.safeParse({
      q: searchParams.get('q') ?? undefined,
      instrument: searchParams.get('instrument') ?? undefined,
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });

    if (!parseResult.success) {
      const errorResponse: ErrorResponse = {
        error: parseResult.error.errors[0]?.message ?? 'Invalid request parameters',
        code: 'VALIDATION_ERROR',
        details: parseResult.error.flatten(),
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const { q, instrument, page, limit } = parseResult.data;
    const sanitizedQuery = sanitizeSearchQuery(q);

    // 2. Supabase 캐시 조회
    const { results: cachedResults, total: cachedTotal } = await searchCache(
      sanitizedQuery,
      page,
      limit
    );

    if (cachedResults.length > 0) {
      const response: SearchResponse = {
        results: cachedResults,
        total: cachedTotal,
        page,
        cached: true,
        query: sanitizedQuery,
      };
      return NextResponse.json(response, {
        headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60' },
      });
    }

    // 3. 캐시 미스 → 악보 데이터 로드
    let savedResults: SheetSummary[] = [];
    const chordifyKey = process.env.CHORDIFY_API_KEY;

    if (chordifyKey) {
      // 3a. Chordify API (키가 있을 때)
      try {
        const chordifyResults = await fetchFromChordify(sanitizedQuery);
        savedResults = await saveChordifyToCache(chordifyResults, instrument);
      } catch (error) {
        const err = error as Error;
        if (err.message === 'EXTERNAL_API_TIMEOUT') {
          return NextResponse.json(
            { error: 'External API timeout. Please try again.', code: 'EXTERNAL_API_ERROR' } satisfies ErrorResponse,
            { status: 503 }
          );
        }
        console.error('[search] Chordify error:', err);
      }
    }

    // 3b. 로컬 song-db 매칭 (18개 curated 곡)
    if (savedResults.length === 0) {
      const localMatches = searchSongDb(sanitizedQuery);
      // "Unknown Artist"(해시 fallback)가 아닌 실제 매칭만 사용
      const realMatches = localMatches.filter((s) => s.artist !== 'Unknown Artist');
      if (realMatches.length > 0) {
        savedResults = await saveChordifyToCache(realMatches, instrument);
      }
    }

    // 3c. Chordu.com 스크래핑 (실제 코드 데이터)
    if (savedResults.length === 0) {
      try {
        const chorduResult = await fetchChorduChords(sanitizedQuery);
        if (chorduResult) {
          savedResults = await saveChordifyToCache([chorduResult], instrument);
          console.info(`[search] Chordu: "${chorduResult.title}" by "${chorduResult.artist}"`);
        }
      } catch (err) {
        console.warn('[search] Chordu scraping failed:', (err as Error).message);
      }
    }

    // 3d. AI 코드 생성 (Chordu 미매칭 + AI 키 설정 시)
    if (savedResults.length === 0 && isAIAvailable()) {
      try {
        const aiResult = await generateChordsWithAI(sanitizedQuery);
        if (aiResult) {
          savedResults = await saveChordifyToCache([aiResult], instrument);
          console.info(`[search] AI generated: "${aiResult.title}" by "${aiResult.artist}"`);
        }
      } catch (err) {
        console.warn('[search] AI chord generation failed:', (err as Error).message);
      }
    }

    // 3e. 최종 fallback → 해시 기반 생성 (모두 실패 시)
    if (savedResults.length === 0) {
      const hashResults = searchSongDb(sanitizedQuery); // Unknown Artist 포함
      savedResults = await saveChordifyToCache(hashResults, instrument);
    }

    const response: SearchResponse = {
      results: savedResults,
      total: savedResults.length,
      page,
      cached: false,
      query: sanitizedQuery,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('[search] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' } satisfies ErrorResponse,
      { status: 500 }
    );
  }
}
