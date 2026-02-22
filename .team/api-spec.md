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

**Response 예시**

```json
{
  "results": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "夜に駆ける",
      "artist": "YOASOBI",
      "key": "A",
      "bpm": 130,
      "difficulty": "intermediate",
      "source": "chordify",
      "thumbnailUrl": "https://...",
      "instrument": "guitar",
      "cached": true
    }
  ],
  "total": 1,
  "page": 1,
  "cached": true,
  "query": "YOASOBI 夜に駆ける"
}
```

**오류 응답**

| 상황 | 코드 | 메시지 |
|------|------|--------|
| 검색어 없음 | 400 | `"q parameter is required"` |
| 외부 API 타임아웃 | 503 | `"External API timeout. Please try again."` |

---

### 3.2 악보 상세 조회 — `GET /api/sheets/[id]`

특정 악보의 전체 데이터를 반환한다. 조회 시 `play_count` 증가.

**Path Parameters**

| 파라미터 | 타입 | 설명 |
|---------|------|------|
| `id` | UUID string | 악보 고유 ID |

**Request Query Parameters**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|------|------|
| `instrument` | `guitar \| ukulele` | 선택 | 악기 타입 (코드 핑거링 응답 조정) |

**Response 200**

```typescript
interface SheetDetailResponse {
  sheet: SheetDetail;
  chordFingerings: Record<string, ChordFingering>;
}

interface ChordFingering {
  chordName: string;
  instrument: 'guitar' | 'ukulele';
  frets: number[];
  fingers: number[];
  barres?: { fret: number; fromString: number; toString: number }[];
  baseFret?: number;
}
```

**오류 응답**

| 상황 | 코드 | 메시지 |
|------|------|--------|
| 악보 없음 | 404 | `"Sheet not found"` |
| 잘못된 UUID | 400 | `"Invalid sheet id"` |

---

### 3.3 일본어 가사 발음 변환 — `POST /api/convert/lyrics`

일본어 가사를 한국어 발음으로 변환한다. 변환 결과는 Supabase `lyrics_cache`에 저장된다.

**Request Body**

```typescript
interface LyricsConvertRequest {
  lyrics: string[];     // 줄 단위 가사 배열 (최대 200줄)
  sheetId?: string;     // 캐싱을 위한 악보 ID (선택)
}
```

**Response 200**

```typescript
interface LyricsConvertResponse {
  lines: {
    original: string;
    pronunciation: string;
    tokens: {
      surface: string;   // 원문 토큰
      reading: string;   // 히라가나 읽기
      korean: string;    // 한국어 발음
    }[];
  }[];
  cached: boolean;
}
```

**Response 예시**

```json
{
  "lines": [
    {
      "original": "夜に駆ける",
      "pronunciation": "요루니 카케루",
      "tokens": [
        { "surface": "夜", "reading": "よる", "korean": "요루" },
        { "surface": "に", "reading": "に", "korean": "니" },
        { "surface": "駆ける", "reading": "かける", "korean": "카케루" }
      ]
    }
  ],
  "cached": false
}
```

**오류 응답**

| 상황 | 코드 | 메시지 |
|------|------|--------|
| 가사 없음 | 400 | `"lyrics array is required"` |
| 너무 많은 줄 | 400 | `"Maximum 200 lines allowed"` |

---

### 3.4 코드 난이도 변환 — `POST /api/convert/chord`

코드 배열을 난이도에 맞는 대체 코드로 변환한다. 클라이언트 사이드에서도 처리 가능하나, API로도 제공.

**Request Body**

```typescript
interface ChordConvertRequest {
  chords: string[];                              // 변환할 코드 배열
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

**Response 예시**

```json
{
  "conversions": [
    { "original": "F", "converted": "Fmaj7", "changed": true },
    { "original": "Am", "converted": "Am", "changed": false },
    { "original": "Bm", "converted": "Bm7", "changed": true }
  ],
  "difficulty": "beginner"
}
```

---

### 3.5 오디오 → MIDI 변환 — `POST /api/convert/audio-to-midi`

오디오 파일을 MIDI로 변환하는 작업을 시작한다.

**Request**

```
Content-Type: multipart/form-data

Fields:
  file: File          (MP3/WAV/OGG, 최대 20MB)
  songId?: string     (연관 악보 ID, 선택)
```

**Response 202 (처리 시작)**

```typescript
interface AudioToMidiJobResponse {
  jobId: string;
  status: 'pending' | 'processing';
  message: string;
}
```

**Webhook Response (완료 시, POST /api/convert/audio-to-midi/webhook)**

```typescript
interface AudioToMidiWebhookPayload {
  jobId: string;
  status: 'done' | 'error';
  midiUrl?: string;
  error?: string;
}
```

**오류 응답**

| 상황 | 코드 | 메시지 |
|------|------|--------|
| 파일 없음 | 400 | `"Audio file is required"` |
| 잘못된 형식 | 400 | `"Only MP3, WAV, OGG files are supported"` |
| 파일 크기 초과 | 400 | `"File size must be under 20MB"` |
| 동시 처리 중 | 429 | `"A conversion job is already in progress"` |

---

### 3.6 MIDI 파일 제공 — `GET /api/midi/[id]`

MIDI 파일을 바이너리로 반환하거나 서명된 Supabase Storage URL로 리다이렉트한다.

**Path Parameters**

| 파라미터 | 타입 | 설명 |
|---------|------|------|
| `id` | UUID string | 악보 또는 변환 작업 ID |

**Response 200**

```
Content-Type: audio/midi
Content-Disposition: attachment; filename="[title].mid"
[MIDI 바이너리 데이터]
```

또는 **Response 302** (Supabase Storage 서명 URL로 리다이렉트)

**오류 응답**

| 상황 | 코드 | 메시지 |
|------|------|--------|
| MIDI 없음 | 404 | `"MIDI file not found"` |

---

### 3.7 즐겨찾기 추가 — `POST /api/favorites`

**인증 필요** (Supabase Auth JWT)

**Request Body**

```typescript
interface AddFavoriteRequest {
  sheetId: string;  // UUID
}
```

**Response 201**

```typescript
interface FavoriteResponse {
  id: string;
  userId: string;
  sheetId: string;
  createdAt: string;
}
```

---

### 3.8 즐겨찾기 목록 — `GET /api/favorites`

**인증 필요** (Supabase Auth JWT)

**Request Query Parameters**

| 파라미터 | 타입 | 기본값 |
|---------|------|--------|
| `page` | number | `1` |
| `limit` | number | `20` |

**Response 200**

```typescript
interface FavoritesListResponse extends PaginatedResponse<SheetSummary> {}
```

---

### 3.9 즐겨찾기 삭제 — `DELETE /api/favorites/[sheetId]`

**인증 필요** (Supabase Auth JWT)

**Path Parameters**

| 파라미터 | 타입 | 설명 |
|---------|------|------|
| `sheetId` | UUID string | 삭제할 악보 ID |

**Response 200**

```json
{ "success": true }
```

---

### 3.10 변환 작업 상태 조회 — `GET /api/convert/audio-to-midi/[jobId]`

**Request Path Parameters**

| 파라미터 | 타입 | 설명 |
|---------|------|------|
| `jobId` | UUID string | 변환 작업 ID |

**Response 200**

```typescript
interface AudioJobStatusResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  midiUrl?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}
```

---

## 4. Supabase 테이블 DDL

> 파일: `supabase/migrations/001_initial.sql`

### 4.1 `sheets` — 악보 캐시 테이블

```sql
CREATE TABLE sheets (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title          TEXT NOT NULL,
  artist         TEXT NOT NULL,
  source         TEXT NOT NULL CHECK (source IN ('chordify', 'manual', 'user_upload')),
  source_url     TEXT,
  key            VARCHAR(10),
  bpm            INTEGER CHECK (bpm > 0 AND bpm < 500),
  time_signature VARCHAR(10) DEFAULT '4/4',
  difficulty     TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  instrument     TEXT CHECK (instrument IN ('guitar', 'ukulele', 'both')) DEFAULT 'guitar',
  sheet_data     JSONB NOT NULL DEFAULT '{}',
  midi_url       TEXT,
  cached_at      TIMESTAMPTZ DEFAULT NOW(),
  expires_at     TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',
  play_count     INTEGER DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sheets_title_fts ON sheets USING GIN (to_tsvector('simple', title));
CREATE INDEX idx_sheets_artist ON sheets (artist);
CREATE INDEX idx_sheets_expires ON sheets (expires_at);
CREATE INDEX idx_sheets_source ON sheets (source);
```

### 4.2 `lyrics_cache` — 가사 발음 캐시

```sql
CREATE TABLE lyrics_cache (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_id      UUID REFERENCES sheets(id) ON DELETE CASCADE,
  original      TEXT NOT NULL,
  converted     JSONB NOT NULL,
  language_from TEXT DEFAULT 'ja',
  language_to   TEXT DEFAULT 'ko',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  expires_at    TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
  UNIQUE (sheet_id, language_from, language_to)
);

CREATE INDEX idx_lyrics_cache_sheet ON lyrics_cache (sheet_id);
CREATE INDEX idx_lyrics_cache_expires ON lyrics_cache (expires_at);
```

### 4.3 `profiles` — 사용자 프로필

```sql
CREATE TABLE profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name          TEXT,
  preferred_instrument  TEXT CHECK (preferred_instrument IN ('guitar', 'ukulele')),
  preferred_difficulty  TEXT CHECK (preferred_difficulty IN ('beginner', 'intermediate', 'advanced')),
  avatar_url            TEXT,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);
```

### 4.4 `favorites` — 즐겨찾기

```sql
CREATE TABLE favorites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES profiles(id) ON DELETE CASCADE,
  sheet_id   UUID REFERENCES sheets(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, sheet_id)
);

CREATE INDEX idx_favorites_user ON favorites (user_id);
CREATE INDEX idx_favorites_sheet ON favorites (sheet_id);
```

### 4.5 `audio_jobs` — 오디오→MIDI 변환 작업

```sql
CREATE TABLE audio_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status        TEXT CHECK (status IN ('pending', 'processing', 'done', 'error')) DEFAULT 'pending',
  audio_url     TEXT NOT NULL,
  midi_url      TEXT,
  error_message TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audio_jobs_user ON audio_jobs (user_id);
CREATE INDEX idx_audio_jobs_status ON audio_jobs (status);
```

### 4.6 자동 updated_at 트리거

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sheets_updated_at
  BEFORE UPDATE ON sheets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER audio_jobs_updated_at
  BEFORE UPDATE ON audio_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

---

## 5. 환경변수 목록

| 변수명 | 필수 | 설명 | 예시 |
|--------|------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | 필수 | Supabase 프로젝트 URL | `https://xxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 필수 | Supabase anon 키 (공개) | `eyJhbGci...` |
| `SUPABASE_SERVICE_ROLE_KEY` | 필수 | Supabase service role 키 (서버 전용) | `eyJhbGci...` |
| `CHORDIFY_API_KEY` | 선택 | Chordify API 키 | `chordify_...` |
| `CHORDIFY_API_BASE_URL` | 선택 | Chordify API 기본 URL | `https://api.chordify.net` |
| `NEXT_PUBLIC_APP_URL` | 필수 | 앱 공개 URL (Webhook 등에 사용) | `https://guitarcode.vercel.app` |
| `SENTRY_DSN` | 선택 | Sentry 오류 추적 DSN | `https://xxx@sentry.io/xxx` |
| `RATE_LIMIT_MAX` | 선택 | 분당 최대 요청 수 | `30` |
| `MIDI_STORAGE_BUCKET` | 선택 | MIDI Storage 버킷명 | `midi-files` |
| `AUDIO_STORAGE_BUCKET` | 선택 | 오디오 업로드 버킷명 | `audio-uploads` |
| `CONVERTED_MIDI_BUCKET` | 선택 | 변환 MIDI 버킷명 | `converted-midi` |

---

## 6. Storage 버킷 구성

| 버킷명 | 용도 | 공개 여부 | 최대 파일 크기 | 허용 MIME |
|--------|------|-----------|--------------|-----------|
| `midi-files` | 악보 연관 MIDI | 공개 read | 5MB | `audio/midi`, `audio/x-midi` |
| `audio-uploads` | 사용자 업로드 오디오 | 비공개 | 20MB | `audio/mpeg`, `audio/wav`, `audio/ogg` |
| `converted-midi` | 변환된 MIDI (서명 URL) | 비공개 | 5MB | `audio/midi`, `audio/x-midi` |

---

## 7. RLS 정책

### `sheets` (공개 읽기, 서버만 쓰기)

```sql
-- 누구나 읽기 가능
ALTER TABLE sheets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sheets_public_read" ON sheets FOR SELECT USING (true);
-- 서버(service role)만 쓰기 가능 (INSERT/UPDATE/DELETE는 service role key 사용)
```

### `favorites` (본인만 CRUD)

```sql
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "favorites_select_own" ON favorites FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "favorites_insert_own" ON favorites FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "favorites_delete_own" ON favorites FOR DELETE
  USING (auth.uid() = user_id);
```

### `profiles` (본인만 수정)

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_public_read" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (auth.uid() = id);
```

### `audio_jobs` (본인만 조회)

```sql
ALTER TABLE audio_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audio_jobs_select_own" ON audio_jobs FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);
```

---

> 문서 버전: 1.0
> 최종 업데이트: 2026-02-22
