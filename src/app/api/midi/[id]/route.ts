/**
 * GET /api/midi/[id]
 * MIDI 파일 제공 엔드포인트
 *
 * - 악보 ID 또는 변환 작업 ID로 MIDI 파일 조회
 * - Supabase Storage에서 MIDI 파일 스트림 또는 서명된 URL 반환
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import type { ErrorResponse } from '@/types/database';

const UUIDSchema = z.string().uuid('Invalid id');

const MIDI_BUCKET = process.env.MIDI_STORAGE_BUCKET ?? 'midi-files';
const CONVERTED_MIDI_BUCKET = process.env.CONVERTED_MIDI_BUCKET ?? 'converted-midi';

async function getMidiUrlFromSheet(id: string): Promise<string | null> {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('guitar_sheets')
    .select('midi_url, title')
    .eq('id', id)
    .single();

  return data?.midi_url ?? null;
}

async function getMidiUrlFromJob(id: string): Promise<string | null> {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('guitar_audio_jobs')
    .select('midi_url, status')
    .eq('id', id)
    .single();

  if (!data || data.status !== 'done') return null;
  return data.midi_url ?? null;
}

async function getSignedMidiUrl(
  bucket: string,
  filePath: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, expiresInSeconds);

  if (error || !data) return null;
  return data.signedUrl;
}

async function streamMidiFromStorage(
  bucket: string,
  filePath: string
): Promise<ArrayBuffer | null> {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.storage.from(bucket).download(filePath);

  if (error || !data) return null;
  return await data.arrayBuffer();
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;

    const idValidation = UUIDSchema.safeParse(id);
    if (!idValidation.success) {
      const errorResponse: ErrorResponse = {
        error: 'Invalid id',
        code: 'VALIDATION_ERROR',
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // 1. guitar_sheets 테이블에서 MIDI URL 조회
    let midiUrl = await getMidiUrlFromSheet(id);
    let isConverted = false;

    // 2. guitar_sheets에 없으면 guitar_audio_jobs 테이블 조회
    if (!midiUrl) {
      midiUrl = await getMidiUrlFromJob(id);
      isConverted = true;
    }

    if (!midiUrl) {
      const errorResponse: ErrorResponse = {
        error: 'MIDI file not found',
        code: 'NOT_FOUND',
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    // 3. 외부 URL이면 리다이렉트 (VULN-006: Supabase 도메인만 허용)
    if (midiUrl.startsWith('http://') || midiUrl.startsWith('https://')) {
      const allowedHosts = [
        process.env.NEXT_PUBLIC_SUPABASE_URL
          ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
          : null,
        'supabase.co',
      ].filter(Boolean);

      let midiHost: string;
      try {
        midiHost = new URL(midiUrl).hostname;
      } catch {
        return NextResponse.json({ error: 'Invalid MIDI URL' }, { status: 400 });
      }

      const isAllowed = allowedHosts.some(
        (h) => midiHost === h || midiHost.endsWith(`.${h}`)
      );
      if (!isAllowed) {
        return NextResponse.json({ error: 'Forbidden redirect target' }, { status: 403 });
      }

      return NextResponse.redirect(midiUrl, { status: 302 });
    }

    // 4. 내부 Storage 경로인 경우
    const bucket = isConverted ? CONVERTED_MIDI_BUCKET : MIDI_BUCKET;

    // 변환된 MIDI는 비공개이므로 서명된 URL 사용
    if (isConverted) {
      const signedUrl = await getSignedMidiUrl(bucket, midiUrl);
      if (!signedUrl) {
        const errorResponse: ErrorResponse = {
          error: 'Failed to generate MIDI access URL',
        };
        return NextResponse.json(errorResponse, { status: 500 });
      }
      return NextResponse.redirect(signedUrl, { status: 302 });
    }

    // 공개 MIDI는 바이너리로 직접 스트림
    const midiBuffer = await streamMidiFromStorage(bucket, midiUrl);
    if (!midiBuffer) {
      const errorResponse: ErrorResponse = {
        error: 'MIDI file not found in storage',
        code: 'NOT_FOUND',
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    const filename = midiUrl.split('/').pop() ?? 'sheet.mid';

    return new NextResponse(midiBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/midi',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': midiBuffer.byteLength.toString(),
        'Cache-Control': 'public, s-maxage=86400',
      },
    });
  } catch (error) {
    console.error('[midi/id] Unexpected error:', error);
    const errorResponse: ErrorResponse = {
      error: 'Internal server error',
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
