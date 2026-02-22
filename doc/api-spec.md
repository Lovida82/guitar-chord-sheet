# API 명세서 (Backend API Specification)
> 작성: backend-dev | 날짜: 2026-02-22 | 버전: 1.0

---

## 목차

1. [기본 정보](#1-기본-정보)
2. [공통 스키마](#2-공통-스키마)
3. [엔드포인트 명세](#3-엔드포인트-명세)
4. [Supabase 테이블 DDL](#4-supabase-테이블-ddl)
5. [환경변수 목록](#5-환경변수-목록)
6. [Storage 버킷 구성](#6-storage-버킷-구성)
7. [RLS 정책](#7-rls-정책)

---

## 1. 기본 정보

| 항목 | 값 |
|------|-----|
| Base URL | `/api` |
| 인증 방식 | Supabase Auth (JWT Bearer Token) |
| Content-Type | `application/json` (파일 업로드 제외) |
| 오류 응답 형식 | `{ error: string, code?: string, details?: unknown }` |
| Rate Limit | IP별 분당 30회 (Vercel Edge Middleware) |

### HTTP 상태 코드 규칙

| 코드 | 의미 |
|------|------|
| 200 | 성공 |
| 201 | 생성 성공 |
| 400 | 잘못된 요청 (Zod 검증 실패) |
| 401 | 인증 필요 |
| 403 | 권한 없음 |
| 404 | 리소스 없음 |
| 429 | Rate limit 초과 |
| 503 | 외부 API 타임아웃 또는 서버 오류 |

---

## 2. 공통 스키마

```typescript
// 페이지네이션
interface PaginationParams {
  page?: number;   // 기본값: 1
  limit?: number;  // 기본값: 20, 최대: 100
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// 공통 오류
interface ErrorResponse {
  error: string;
  code?: 'VALIDATION_ERROR' | 'NOT_FOUND' | 'EXTERNAL_API_ERROR' | 'UNAUTHORIZED' | 'RATE_LIMIT';
  details?: unknown;
}

// 악보 데이터 정규화 스키마
interface SheetData {
  sections: SheetSection[];
  chords: string[];
  lyrics?: LyricLine[];
}

interface SheetSection {
  index: number;
  label: string;
  measures: Measure[];
  startTick: number;
  endTick: number;
}

interface Measure {
  index: number;
  beats: Beat[];
}

interface Beat {
  position: number;
  chord?: string;
  lyric?: string;
}

interface LyricLine {
  sectionIndex: number;
  text: string;
  pronunciation?: string;
}

// 악보 요약
interface SheetSummary {
  id: string;
  title: string;
  artist: string;
  key: string;
  bpm: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  source: string;
  thumbnailUrl?: string;
  instrument: 'guitar' | 'ukulele' | 'both';
  cached: boolean;
}

// 악보 상세
interface SheetDetail extends SheetSummary {
  timeSignature: string;
  sourceUrl?: string;
  sheetData: SheetData;
  midiUrl?: string;
  cachedAt: string;
  expiresAt?: string;
  playCount: number;
}
```

---

## 3. 엔드포인트 명세

### 3.1 악보 검색 — `GET /api/search`

악보를 검색하고 Supabase 캐시에서 조회하거나 외부 API를 호출한다.

**Request Query Parameters**

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|---------|------|------|--------|------|
| `q` | string | 필수 | - | 검색어 (곡명 또는 아티스트명, 한/영/일 가능) |
| `instrument` | `guitar \| ukulele` | 선택 | `guitar` | 악기 타입 |
| `page` | number | 선택 | `1` | 페이지 번호 |
| `limit` | number | 선택 | `20` | 페이지당 결과 수 (최대 50) |

**Response 200**

```typescript
interface SearchResponse {
  results: SheetSummary[];
  total: number;
  page: number;
  cached: boolean;
  query: string;
}
```

**오류 응답**

| 상황 | 코드 | 메시지 |
|------|------|--------|
| 검색어 없음 | 400 | `"q parameter is required"` |
| 외부 API 타임아웃 | 503 | `"External API timeout. Please try again."` |

---

### 3.2 악보 상세 조회 — `GET /api/sheets/[id]`

**Response 200**

```typescript
interface SheetDetailResponse {
  sheet: SheetDetail;
  chordFingerings: Record<string, ChordFingering>;
}
```

---

### 3.3 일본어 가사 발음 변환 — `POST /api/convert/lyrics`

**Request Body**

```typescript
interface LyricsConvertRequest {
  lyrics: string[];
  sheetId?: string;
}
```

**Response 200**

```typescript
interface LyricsConvertResponse {
  lines: {
    original: string;
    pronunciation: string;
    tokens: { surface: string; reading: string; korean: string }[];
  }[];
  cached: boolean;
}
```

---

### 3.4 코드 난이도 변환 — `POST /api/convert/chord`

**Request Body**

```typescript
interface ChordConvertRequest {
  chords: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  instrument?: 'guitar' | 'ukulele';
}
```

**Response 200**

```typescript
interface ChordConvertResponse {
  conversions: {
    original: string;
    converted: string;
    changed: boolean;
    fingering?: ChordFingering;
  }[];
  difficulty: string;
}
```

---

### 3.5 오디오 → MIDI 변환 — `POST /api/convert/audio-to-midi`

**Request**: `multipart/form-data` (file: MP3/WAV/OGG ≤20MB, songId?: string)

**Response 202**: `{ jobId: string, status: 'pending' | 'processing', message: string }`

---

### 3.6 MIDI 파일 제공 — `GET /api/midi/[id]`

**Response 200**: MIDI 바이너리 또는 302 리다이렉트

---

### 3.7~3.9 즐겨찾기 — `POST/GET/DELETE /api/favorites`

인증 필수 (JWT Bearer Token). 상세는 `.team/api-spec.md` 참조.

---

### 3.10 변환 작업 상태 — `GET /api/convert/audio-to-midi/[jobId]`

**Response 200**: `{ jobId, status, midiUrl?, errorMessage?, createdAt, updatedAt }`

---

## 4. Supabase 테이블 DDL

> 전체 DDL: `supabase/migrations/001_initial.sql`

### 주요 테이블

| 테이블 | 용도 |
|--------|------|
| `sheets` | 악보 메타데이터 및 sheet_data JSON 캐시 |
| `lyrics_cache` | 일본어 발음 변환 결과 캐시 |
| `profiles` | 사용자 프로필 (auth.users 연동) |
| `favorites` | 사용자 즐겨찾기 |
| `audio_jobs` | 오디오→MIDI 변환 작업 큐 |

---

## 5. 환경변수 목록

| 변수명 | 필수 | 설명 |
|--------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | 필수 | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 필수 | Supabase anon 키 |
| `SUPABASE_SERVICE_ROLE_KEY` | 필수 | Supabase service role 키 (서버 전용) |
| `CHORDIFY_API_KEY` | 선택 | Chordify API 키 |
| `CHORDIFY_API_BASE_URL` | 선택 | Chordify API 기본 URL |
| `NEXT_PUBLIC_APP_URL` | 필수 | 앱 공개 URL |
| `SENTRY_DSN` | 선택 | Sentry DSN |
| `RATE_LIMIT_MAX` | 선택 | 분당 최대 요청 수 (기본: 30) |

---

## 6. Storage 버킷

| 버킷명 | 용도 | 공개 | 최대 크기 |
|--------|------|------|---------|
| `midi-files` | 악보 연관 MIDI | 공개 | 5MB |
| `audio-uploads` | 사용자 업로드 오디오 | 비공개 | 20MB |
| `converted-midi` | 변환된 MIDI | 비공개 | 5MB |

---

> 문서 버전: 1.0 | 최종 업데이트: 2026-02-22
