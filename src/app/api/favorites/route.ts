/**
 * POST /api/favorites — 즐겨찾기 추가
 * GET  /api/favorites — 즐겨찾기 목록 조회
 *
 * 인증 필요 (Supabase Auth JWT)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { rowToSheetSummary } from '@/lib/sheet-parser';
import type { FavoriteResponse, ErrorResponse } from '@/types/database';

// ====== 인증 헬퍼 ======

async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

// ====== 요청 검증 스키마 ======

const AddFavoriteSchema = z.object({
  sheetId: z.string().uuid('Invalid sheet id'),
});

const ListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// ====== POST /api/favorites ======

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 인증 확인
    const user = await getAuthenticatedUser();
    if (!user) {
      const errorResponse: ErrorResponse = {
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    // 요청 파싱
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

    const parseResult = AddFavoriteSchema.safeParse(body);
    if (!parseResult.success) {
      const errorResponse: ErrorResponse = {
        error: parseResult.error.errors[0]?.message ?? 'Invalid request',
        code: 'VALIDATION_ERROR',
        details: parseResult.error.flatten(),
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const { sheetId } = parseResult.data;

    // 악보 존재 확인
    const adminSupabase = createSupabaseAdminClient();
    const { data: sheet } = await adminSupabase
      .from('guitar_sheets')
      .select('id')
      .eq('id', sheetId)
      .single();

    if (!sheet) {
      const errorResponse: ErrorResponse = {
        error: 'Sheet not found',
        code: 'NOT_FOUND',
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    // 즐겨찾기 추가
    const { data: favorite, error } = await adminSupabase
      .from('guitar_favorites')
      .insert({ user_id: user.id, sheet_id: sheetId })
      .select()
      .single();

    if (error) {
      // UNIQUE 제약 위반 = 이미 즐겨찾기됨
      if (error.code === '23505') {
        const errorResponse: ErrorResponse = {
          error: 'Sheet is already in favorites',
          code: 'VALIDATION_ERROR',
        };
        return NextResponse.json(errorResponse, { status: 409 });
      }
      throw error;
    }

    const response: FavoriteResponse = {
      id: favorite.id,
      userId: favorite.user_id,
      sheetId: favorite.sheet_id,
      createdAt: favorite.created_at,
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error('[favorites POST] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

// ====== GET /api/favorites ======

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // 인증 확인
    const user = await getAuthenticatedUser();
    if (!user) {
      const errorResponse: ErrorResponse = {
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    // 쿼리 파라미터 파싱
    const { searchParams } = new URL(request.url);
    const parseResult = ListQuerySchema.safeParse({
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
    });

    const { page, limit } = parseResult.success
      ? parseResult.data
      : { page: 1, limit: 20 };

    const offset = (page - 1) * limit;

    const adminSupabase = createSupabaseAdminClient();

    // 즐겨찾기 + 악보 데이터 JOIN 조회
    const { data, error, count } = await adminSupabase
      .from('guitar_favorites')
      .select('sheet_id, created_at, guitar_sheets(*)', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw error;
    }

    const sheets = (data ?? [])
      .map((fav) => {
        const sheet = (fav as { sheet_id: string; created_at: string; guitar_sheets: unknown }).guitar_sheets;
        if (!sheet || typeof sheet !== 'object') return null;
        return rowToSheetSummary(sheet as Parameters<typeof rowToSheetSummary>[0], true);
      })
      .filter(Boolean);

    return NextResponse.json({
      data: sheets,
      total: count ?? 0,
      page,
      limit,
      hasMore: offset + limit < (count ?? 0),
    });
  } catch (error) {
    console.error('[favorites GET] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
