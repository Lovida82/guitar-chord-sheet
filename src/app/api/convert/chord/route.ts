/**
 * POST /api/convert/chord
 * 코드 난이도 변환 엔드포인트
 *
 * - CHORD_SUBSTITUTION_MAP 기반으로 코드를 난이도에 맞게 변환
 * - 대체 코드 핑거링 데이터도 함께 반환
 * - 클라이언트 사이드에서도 처리 가능하나 API로도 제공
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { simplifyChords } from '@/lib/chord-simplifier';
import { getChordFingering } from '@/lib/chord-db';
import type { ChordConvertResponse, ErrorResponse, Difficulty } from '@/types/database';

// ====== 요청 검증 스키마 ======
const ChordConvertSchema = z.object({
  chords: z
    .array(z.string().min(1).max(20))
    .min(1, 'chords array must not be empty')
    .max(500, 'Maximum 500 chords allowed'),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  instrument: z.enum(['guitar', 'ukulele']).default('guitar'),
});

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

    const parseResult = ChordConvertSchema.safeParse(body);
    if (!parseResult.success) {
      const errorResponse: ErrorResponse = {
        error: parseResult.error.errors[0]?.message ?? 'Invalid request',
        code: 'VALIDATION_ERROR',
        details: parseResult.error.flatten(),
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const { chords, difficulty, instrument } = parseResult.data;

    // 2. 코드 변환
    const conversionResults = simplifyChords(chords, difficulty as Difficulty);

    // 3. 대체 코드 핑거링 데이터 포함
    const conversions = conversionResults.map((result) => {
      const fingering = getChordFingering(result.converted, instrument);
      return {
        original: result.original,
        converted: result.converted,
        changed: result.changed,
        fingering: fingering ?? undefined,
      };
    });

    const response: ChordConvertResponse = {
      conversions,
      difficulty,
    };

    return NextResponse.json(response, {
      headers: {
        // 같은 입력에 대해 캐시 가능
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    console.error('[convert/chord] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
