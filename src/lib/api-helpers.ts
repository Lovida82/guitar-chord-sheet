/**
 * API 공통 헬퍼 유틸리티
 *
 * - 표준화된 에러 응답 생성
 * - 요청 인증 확인
 * - 공통 응답 헤더 설정
 */

import { NextResponse } from 'next/server';
import type { ErrorResponse } from '@/types/database';

// ====== 표준 에러 응답 생성 ======

export function createErrorResponse(
  message: string,
  status: number,
  code?: ErrorResponse['code'],
  details?: unknown
): NextResponse {
  const body: ErrorResponse = {
    error: message,
    ...(code && { code }),
    ...(details !== undefined && { details }),
  };
  return NextResponse.json(body, { status });
}

export const ApiErrors = {
  badRequest: (message: string, details?: unknown) =>
    createErrorResponse(message, 400, 'VALIDATION_ERROR', details),

  unauthorized: (message = 'Authentication required') =>
    createErrorResponse(message, 401, 'UNAUTHORIZED'),

  forbidden: (message = 'Permission denied') =>
    createErrorResponse(message, 403),

  notFound: (resource = 'Resource') =>
    createErrorResponse(`${resource} not found`, 404, 'NOT_FOUND'),

  conflict: (message: string) =>
    createErrorResponse(message, 409, 'VALIDATION_ERROR'),

  rateLimited: (message = 'Too many requests') =>
    createErrorResponse(message, 429, 'RATE_LIMIT'),

  externalApiError: (message: string) =>
    createErrorResponse(message, 503, 'EXTERNAL_API_ERROR'),

  internalError: (message = 'Internal server error') =>
    createErrorResponse(message, 500),
} as const;

// ====== JSON 파싱 헬퍼 ======

export async function parseJsonBody<T = unknown>(
  request: Request
): Promise<{ data: T; error: null } | { data: null; error: NextResponse }> {
  try {
    const data = (await request.json()) as T;
    return { data, error: null };
  } catch {
    return {
      data: null,
      error: ApiErrors.badRequest('Invalid JSON body'),
    };
  }
}

// ====== 공통 응답 헤더 ======

export function withCacheHeaders(
  response: NextResponse,
  options: {
    maxAge?: number;
    staleWhileRevalidate?: number;
    isPrivate?: boolean;
  } = {}
): NextResponse {
  const { maxAge = 300, staleWhileRevalidate = 60, isPrivate = false } = options;
  const visibility = isPrivate ? 'private' : 'public';
  response.headers.set(
    'Cache-Control',
    `${visibility}, s-maxage=${maxAge}, stale-while-revalidate=${staleWhileRevalidate}`
  );
  return response;
}

export function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  return response;
}

// ====== 페이지네이션 헬퍼 ======

export interface PaginationOptions {
  page: number;
  limit: number;
}

export function getPaginationRange(options: PaginationOptions): {
  from: number;
  to: number;
} {
  const { page, limit } = options;
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  return { from, to };
}

export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  options: PaginationOptions
) {
  const { page, limit } = options;
  return {
    data,
    total,
    page,
    limit,
    hasMore: page * limit < total,
  };
}
