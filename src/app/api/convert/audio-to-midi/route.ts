/**
 * POST /api/convert/audio-to-midi
 * 오디오 → MIDI 변환 작업 시작 엔드포인트
 *
 * 흐름:
 * 1. 오디오 파일 유효성 검사 (형식, 크기)
 * 2. Supabase Storage `audio-uploads` 버킷에 업로드
 * 3. `guitar_audio_jobs` 테이블에 작업 레코드 생성
 * 4. 작업 ID와 status: 'pending' 반환
 * 5. 백그라운드에서 변환 처리 (Edge Function or 외부 서비스)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AudioToMidiJobResponse, ErrorResponse } from '@/types/database';

// ====== 파일 유효성 검사 상수 ======
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const ALLOWED_MIME_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/x-wav'];
const ALLOWED_EXTENSIONS = ['.mp3', '.wav', '.ogg'];

// ====== 요청 검증 스키마 ======
const AudioJobQuerySchema = z.object({
  songId: z.string().uuid().optional(),
});

// ====== 파일 유효성 검사 ======

interface FileValidationResult {
  valid: boolean;
  error?: string;
}

function validateAudioFile(file: File): FileValidationResult {
  // MIME 타입 검사
  if (!ALLOWED_MIME_TYPES.includes(file.type) && file.type !== '') {
    return {
      valid: false,
      error: `Only MP3, WAV, OGG files are supported. Got: ${file.type}`,
    };
  }

  // 파일 확장자 검사 (MIME 타입이 비어있는 경우 대비)
  const fileName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  if (!hasValidExtension) {
    return {
      valid: false,
      error: 'Only MP3, WAV, OGG files are supported',
    };
  }

  // 파일 크기 검사
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size must be under 20MB. Got: ${(file.size / 1024 / 1024).toFixed(1)}MB`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'Audio file is empty',
    };
  }

  return { valid: true };
}

// ====== 사용자의 진행 중인 작업 확인 ======

async function hasActiveJob(userId: string | null): Promise<boolean> {
  if (!userId) return false;

  const supabase = createSupabaseAdminClient();
  const { count } = await supabase
    .from('guitar_audio_jobs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .in('status', ['pending', 'processing']);

  return (count ?? 0) > 0;
}

// ====== Supabase Storage에 오디오 업로드 ======

async function uploadAudioToStorage(
  file: File,
  userId: string | null
): Promise<string> {
  const supabase = createSupabaseAdminClient();
  const bucket = process.env.AUDIO_STORAGE_BUCKET ?? 'audio-uploads';

  const timestamp = Date.now();
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = userId
    ? `${userId}/${timestamp}_${sanitizedName}`
    : `anonymous/${timestamp}_${sanitizedName}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, buffer, {
      contentType: file.type || 'audio/mpeg',
      upsert: false,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  return data.path;
}

// ====== 변환 작업 레코드 생성 ======

async function createAudioJob(
  audioPath: string,
  userId: string | null
): Promise<string> {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from('guitar_audio_jobs')
    .insert({
      user_id: userId,
      status: 'pending',
      audio_url: audioPath,
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error(`Failed to create audio job: ${error?.message ?? 'Unknown error'}`);
  }

  return data.id;
}

// ====== Route Handler ======

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 1. Content-Type 확인
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      const errorResponse: ErrorResponse = {
        error: 'Content-Type must be multipart/form-data',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // 2. FormData 파싱
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      const errorResponse: ErrorResponse = {
        error: 'Failed to parse form data',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const file = formData.get('file');
    const songId = formData.get('songId');

    // 3. 파일 존재 확인
    if (!file || !(file instanceof File)) {
      const errorResponse: ErrorResponse = {
        error: 'Audio file is required',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // 4. songId 검증 (있는 경우)
    const queryParse = AudioJobQuerySchema.safeParse({ songId });
    if (!queryParse.success) {
      const errorResponse: ErrorResponse = {
        error: 'Invalid songId format',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // 5. 파일 유효성 검사
    const validation = validateAudioFile(file);
    if (!validation.valid) {
      const errorResponse: ErrorResponse = {
        error: validation.error ?? 'Invalid audio file',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // 6. 현재 사용자 확인
    const supabaseServer = await createSupabaseServerClient();
    const { data: { user } } = await supabaseServer.auth.getUser();
    const userId = user?.id ?? null;

    // 7. 동시 처리 중인 작업 확인
    if (userId && await hasActiveJob(userId)) {
      const errorResponse: ErrorResponse = {
        error: 'A conversion job is already in progress',
        code: 'RATE_LIMIT',
      };
      return NextResponse.json(errorResponse, { status: 429 });
    }

    // 8. Supabase Storage에 업로드
    const audioPath = await uploadAudioToStorage(file, userId);

    // 9. 작업 레코드 생성
    const jobId = await createAudioJob(audioPath, userId);

    // 10. 응답 반환 (즉시)
    const response: AudioToMidiJobResponse = {
      jobId,
      status: 'pending',
      message: 'Audio conversion job started. Poll /api/convert/audio-to-midi/status for updates.',
    };

    return NextResponse.json(response, { status: 202 });
  } catch (error) {
    console.error('[convert/audio-to-midi] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Failed to start audio conversion',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

// ====== GET /api/convert/audio-to-midi/webhook (Supabase Edge Function 콜백) ======
// 실제 변환은 Supabase Edge Function에서 처리하고 완료 시 webhook 호출

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  // Webhook: 변환 작업 상태 업데이트 (WEBHOOK_SECRET 인증 필수)
  try {
    // VULN-001 수정: Webhook secret 헤더 검증
    const webhookSecret = process.env.WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });
    }
    const authHeader = request.headers.get('x-webhook-secret');
    if (!authHeader || authHeader !== webhookSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json() as {
      jobId: string;
      status: 'done' | 'error';
      midiUrl?: string;
      error?: string;
    };

    if (!body.jobId || !body.status) {
      return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    await supabase
      .from('guitar_audio_jobs')
      .update({
        status: body.status,
        midi_url: body.midiUrl ?? null,
        error_message: body.error ?? null,
      })
      .eq('id', body.jobId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[convert/audio-to-midi] Webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
