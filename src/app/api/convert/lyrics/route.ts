/**
 * POST /api/convert/lyrics
 * 일본어 가사 → 한국어 발음 변환 엔드포인트
 *
 * - kuroshiro + kuromoji 기반 서버 사이드 형태소 분석
 * - 변환 결과 Supabase `guitar_lyrics_cache` 테이블에 캐싱
 * - sheetId 있으면 캐시 우선 조회
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { convertLyrics } from '@/lib/japanese-reading';
import type { LyricsConvertResponse, ErrorResponse, LyricsConvertResult } from '@/types/database';

// ====== 요청 검증 스키마 ======
const LyricsConvertSchema = z.object({
  lyrics: z
    .array(z.string().max(500))
    .min(1, 'lyrics array must not be empty')
    .max(200, 'Maximum 200 lines allowed'),
  sheetId: z.string().uuid().optional(),
});

// ====== 캐시 조회 ======

async function checkCache(sheetId: string): Promise<LyricsConvertResult | null> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('guitar_lyrics_cache')
      .select('converted')
      .eq('sheet_id', sheetId)
      .eq('language_from', 'ja')
      .eq('language_to', 'ko')
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error || !data) return null;
    return data.converted as LyricsConvertResult;
  } catch {
    return null;
  }
}

// ====== 캐시 저장 ======

async function saveToCache(
  sheetId: string,
  originalLyrics: string[],
  result: LyricsConvertResult
): Promise<void> {
  try {
    const supabase = createSupabaseAdminClient();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await supabase.from('guitar_lyrics_cache').upsert(
      {
        sheet_id: sheetId,
        original: originalLyrics.join('\n'),
        converted: result,
        language_from: 'ja',
        language_to: 'ko',
        expires_at: expiresAt.toISOString(),
      },
      { onConflict: 'sheet_id,language_from,language_to' }
    );
  } catch (err) {
    console.error('[convert/lyrics] Cache save error:', err);
  }
}

// ====== Route Handler ======

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 1. 요청 파싱 및 검증
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      const errorResponse: ErrorResponse = {
        error: 'Invalid JSON body',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const parseResult = LyricsConvertSchema.safeParse(body);
    if (!parseResult.success) {
      const errorResponse: ErrorResponse = {
        error: parseResult.error.errors[0]?.message ?? 'Invalid request',
        code: 'VALIDATION_ERROR',
        details: parseResult.error.flatten(),
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const { lyrics, sheetId } = parseResult.data;

    // 2. 캐시 확인 (sheetId 있을 때)
    if (sheetId) {
      const cached = await checkCache(sheetId);
      if (cached) {
        const response: LyricsConvertResponse = {
          lines: cached.lines,
          cached: true,
        };
        return NextResponse.json(response);
      }
    }

    // 3. kuroshiro로 변환
    const lines = await convertLyrics(lyrics);

    const result: LyricsConvertResult = { lines };

    // 4. 캐시 저장 (fire-and-forget)
    if (sheetId) {
      saveToCache(sheetId, lyrics, result).catch((err) =>
        console.warn('[convert/lyrics] Cache save failed:', err)
      );
    }

    // 5. 응답
    const response: LyricsConvertResponse = {
      lines,
      cached: false,
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'private, no-cache',
      },
    });
  } catch (error) {
    console.error('[convert/lyrics] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error during lyrics conversion',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
