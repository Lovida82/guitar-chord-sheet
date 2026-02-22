/**
 * GET /api/convert/audio-to-midi/[jobId]
 * 오디오 → MIDI 변환 작업 상태 조회
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import type { AudioJobStatusResponse, ErrorResponse } from '@/types/database';

const UUIDSchema = z.string().uuid('Invalid job id');

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
): Promise<NextResponse> {
  try {
    const { jobId } = await params;

    const idValidation = UUIDSchema.safeParse(jobId);
    if (!idValidation.success) {
      const errorResponse: ErrorResponse = {
        error: 'Invalid job id',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const { data: job, error } = await supabase
      .from('guitar_audio_jobs')
      .select('id, status, midi_url, error_message, created_at, updated_at')
      .eq('id', jobId)
      .single();

    if (error || !job) {
      const errorResponse: ErrorResponse = {
        error: 'Job not found',
        code: 'NOT_FOUND',
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    const response: AudioJobStatusResponse = {
      jobId: job.id,
      status: job.status,
      midiUrl: job.midi_url ?? undefined,
      errorMessage: job.error_message ?? undefined,
      createdAt: job.created_at,
      updatedAt: job.updated_at,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('[convert/audio-to-midi/jobId] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
