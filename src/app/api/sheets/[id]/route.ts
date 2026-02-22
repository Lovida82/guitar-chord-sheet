/**
 * GET /api/sheets/[id]
 * 악보 상세 조회 엔드포인트
 *
 * - Supabase `guitar_sheets` 테이블에서 ID로 조회
 * - 조회 시 play_count 증가
 * - 코드 핑거링 데이터 포함
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { rowToSheetDetail, extractUniqueChords } from '@/lib/sheet-parser';
import { getChordFingerings } from '@/lib/chord-db';
import type { SheetDetailResponse, ErrorResponse } from '@/types/database';

// UUID 검증 스키마
const UUIDSchema = z.string().uuid('Invalid sheet id');

const QuerySchema = z.object({
  instrument: z.enum(['guitar', 'ukulele']).default('guitar'),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;

    // 1. ID 검증
    const idValidation = UUIDSchema.safeParse(id);
    if (!idValidation.success) {
      const errorResponse: ErrorResponse = {
        error: 'Invalid sheet id',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // 2. 쿼리 파라미터 검증
    const { searchParams } = new URL(request.url);
    const queryParse = QuerySchema.safeParse({
      instrument: searchParams.get('instrument'),
    });
    const instrument = queryParse.success ? queryParse.data.instrument : 'guitar';

    const supabase = createSupabaseAdminClient();

    // 3. DB 조회
    const { data: sheet, error } = await supabase
      .from('guitar_sheets')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !sheet) {
      const errorResponse: ErrorResponse = {
        error: 'Sheet not found',
        code: 'NOT_FOUND',
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    // 4. play_count 증가 (fire-and-forget)
    supabase
      .from('guitar_sheets')
      .update({ play_count: sheet.play_count + 1 })
      .eq('id', id)
      .then(() => {})
      .catch((err: unknown) => console.warn('[sheets/id] play_count update failed:', err));

    // 5. 코드 핑거링 데이터 조회
    const chords = extractUniqueChords(sheet.sheet_data);
    const chordFingerings = getChordFingerings(chords, instrument);

    // 6. 응답 구성
    const response: SheetDetailResponse = {
      sheet: rowToSheetDetail(sheet, true),
      chordFingerings,
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=120',
      },
    });
  } catch (error) {
    console.error('[sheets/id] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
