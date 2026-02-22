/**
 * GET /api/search
 * 악보 검색 엔드포인트
 *
 * 1. Supabase `sheets` 테이블 풀텍스트 검색 (캐시 히트)
 * 2. 캐시 미스 시 외부 API(Chordify) 호출
 * 3. 외부 API 응답 정규화 후 Supabase에 저장(캐싱)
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
import type { SearchResponse, ErrorResponse, SheetSummary } from '@/types/database';

// ====== 요청 검증 스키마 ======
const SearchQuerySchema = z.object({
  q: z.string().min(1, 'Search query is required').max(200),
  instrument: z.enum(['guitar', 'ukulele']).default('guitar'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// ====== 외부 API 호출 ======

async function fetchFromChordify(
  query: string,
  _instrument: string
): Promise<ChordifyAPIResponse[]> {
  const apiKey = process.env.CHORDIFY_API_KEY;
  const baseUrl = process.env.CHORDIFY_API_BASE_URL ?? 'https://api.chordify.net';

  if (!apiKey) {
    console.warn('[search] CHORDIFY_API_KEY not set, returning mock data');
    return getMockResults(query);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000); // 5초 타임아웃

  try {
    const url = new URL('/api/v1/search', baseUrl);
    url.searchParams.set('q', query);
    url.searchParams.set('limit', '10');

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Chordify API error: ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data.results) ? data.results : [];
  } catch (error) {
    clearTimeout(timeout);
    if ((error as Error).name === 'AbortError') {
      throw new Error('EXTERNAL_API_TIMEOUT');
    }
    throw error;
  }
}

/**
 * 개발/테스트용 목 데이터 (Chordify API 키 없을 때)
 */
function getMockResults(query: string): ChordifyAPIResponse[] {
  return [
    {
      title: query || '夜に駆ける',
      artist: 'YOASOBI',
      bpm: 130,
      key: 'A',
      timeSignature: '4/4',
      sections: [
        {
          label: 'Verse 1',
          startTime: 0,
          endTime: 16,
          beats: [
            { time: 0, chord: 'A', confidence: 0.95 },
            { time: 2, chord: 'F#m', confidence: 0.9 },
            { time: 4, chord: 'D', confidence: 0.92 },
            { time: 6, chord: 'E', confidence: 0.88 },
            { time: 8, chord: 'A', confidence: 0.95 },
            { time: 10, chord: 'C#m', confidence: 0.87 },
            { time: 12, chord: 'Bm', confidence: 0.91 },
            { time: 14, chord: 'E', confidence: 0.93 },
          ],
        },
        {
          label: 'Chorus',
          startTime: 16,
          endTime: 32,
          beats: [
            { time: 16, chord: 'A', confidence: 0.96 },
            { time: 18, chord: 'F#m', confidence: 0.91 },
            { time: 20, chord: 'D', confidence: 0.94 },
            { time: 22, chord: 'E', confidence: 0.89 },
          ],
        },
      ],
      lyrics: ['夜に駆ける', '二人で過ごした', 'あの夏の日々'],
    },
  ];
}

// ====== Supabase 캐시 조회 ======

async function searchCache(
  query: string,
  page: number,
  limit: number
): Promise<{ results: SheetSummary[]; total: number }> {
  const supabase = createSupabaseAdminClient();
  const offset = (page - 1) * limit;

  // 풀텍스트 검색 (title + artist)
  const { data, error, count } = await supabase
    .from('sheets')
    .select('*', { count: 'exact' })
    .or(`title.ilike.%${query}%,artist.ilike.%${query}%`)
    .gt('expires_at', new Date().toISOString()) // 만료되지 않은 것만
    .range(offset, offset + limit - 1)
    .order('play_count', { ascending: false });

  if (error) {
    console.error('[search] Cache query error:', error);
    return { results: [], total: 0 };
  }

  const results = (data ?? []).map((row) => rowToSheetSummary(row, true));
  return { results, total: count ?? 0 };
}

// ====== 외부 결과 → DB 저장 ======

async function saveToCache(
  externalResults: ChordifyAPIResponse[],
  instrument: 'guitar' | 'ukulele'
): Promise<SheetSummary[]> {
  const supabase = createSupabaseAdminClient();
  const savedResults: SheetSummary[] = [];

  for (const result of externalResults) {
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
        .from('sheets')
        .upsert(insertData, { onConflict: 'title,artist' })
        .select()
        .single();

      if (error) {
        console.error('[search] Cache save error:', error);
        continue;
      }

      if (data) {
        savedResults.push(rowToSheetSummary(data, false));
      }
    } catch (err) {
      console.error('[search] Sheet normalization error:', err);
    }
  }

  return savedResults;
}

// ====== Route Handler ======

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // 1. 요청 파라미터 파싱 및 검증
    const { searchParams } = new URL(request.url);
    const parseResult = SearchQuerySchema.safeParse({
      q: searchParams.get('q'),
      instrument: searchParams.get('instrument'),
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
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
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
        },
      });
    }

    // 3. 캐시 미스 → 외부 API 호출
    let externalResults: ChordifyAPIResponse[];
    try {
      externalResults = await fetchFromChordify(sanitizedQuery, instrument);
    } catch (error) {
      const err = error as Error;
      if (err.message === 'EXTERNAL_API_TIMEOUT') {
        const errorResponse: ErrorResponse = {
          error: 'External API timeout. Please try again.',
          code: 'EXTERNAL_API_ERROR',
        };
        return NextResponse.json(errorResponse, { status: 503 });
      }
      throw error;
    }

    // 4. 외부 결과 DB에 저장
    const savedResults = await saveToCache(externalResults, instrument);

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
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
