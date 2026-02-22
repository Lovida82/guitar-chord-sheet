/**
 * Next.js Proxy (구 Middleware)
 *
 * 역할:
 * 1. Supabase 세션 갱신 (모든 요청)
 * 2. Rate limiting (API 경로)
 * 3. 인증 보호 경로 처리
 */

import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // 1. Rate limiting (API 경로)
  if (pathname.startsWith('/api/')) {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      request.headers.get('x-real-ip') ??
      'unknown';

    // Vercel Edge Middleware 환경에서는 KV 스토어 등으로 구현.
    // 여기서는 헤더 기반 간단한 차단 처리.
    // 실제 rate limiting은 Vercel의 firewall 또는 Upstash Redis 연동 권장.
    const rateLimitHeader = request.headers.get('x-ratelimit-remaining');
    if (rateLimitHeader === '0') {
      return NextResponse.json(
        { error: 'Rate limit exceeded', code: 'RATE_LIMIT' },
        { status: 429 }
      );
    }

    // 보안 헤더 추가
    const response = await updateSession(request);
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('X-Client-IP', ip);

    return response;
  }

  // 2. Supabase 세션 갱신 (모든 페이지 요청)
  return await updateSession(request);
}

export const config = {
  matcher: [
    // 정적 파일, 이미지 최적화, favicon 제외
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
