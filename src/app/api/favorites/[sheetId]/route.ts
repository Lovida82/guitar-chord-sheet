/**
 * DELETE /api/favorites/[sheetId]
 * 즐겨찾기 삭제 엔드포인트
 *
 * 인증 필요 (Supabase Auth JWT)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import type { ErrorResponse } from '@/types/database';

const UUIDSchema = z.string().uuid('Invalid sheet id');

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ sheetId: string }> }
): Promise<NextResponse> {
  try {
    const { sheetId } = await params;

    // ID 검증
    const idValidation = UUIDSchema.safeParse(sheetId);
    if (!idValidation.success) {
      const errorResponse: ErrorResponse = {
        error: 'Invalid sheet id',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // 인증 확인
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      const errorResponse: ErrorResponse = {
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    // 즐겨찾기 삭제
    const adminSupabase = createSupabaseAdminClient();
    const { error, count } = await adminSupabase
      .from('guitar_favorites')
      .delete({ count: 'exact' })
      .eq('user_id', user.id)
      .eq('sheet_id', sheetId);

    if (error) {
      throw error;
    }

    if (!count || count === 0) {
      const errorResponse: ErrorResponse = {
        error: 'Favorite not found',
        code: 'NOT_FOUND',
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[favorites/sheetId DELETE] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
