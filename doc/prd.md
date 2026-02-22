# Product Requirements Document (PRD)
> 기타/우쿨렐레 코드 악보 웹 애플리케이션
> 작성: prd-writer | 날짜: 2026-02-22 | 버전: 1.0

---

## 목차

1. [프로젝트 개요](#1-프로젝트-개요)
2. [사용자 스토리](#2-사용자-스토리)
3. [기능 명세](#3-기능-명세)
4. [데이터 모델](#4-데이터-모델)
5. [비기능 요구사항](#5-비기능-요구사항)
6. [기술 의존성 및 외부 API 목록](#6-기술-의존성-및-외부-api-목록)
7. [구현 우선순위 (MoSCoW)](#7-구현-우선순위-moscow)

---

## 1. 프로젝트 개요

### 1.1 배경

기타와 우쿨렐레를 독학하는 한국 사용자(특히 J-POP / 일본 음악 팬)는 일본어 곡의 코드 악보를 찾을 때 다음과 같은 어려움을 겪는다.

- 여러 악보 사이트를 수동으로 비교해야 한다.
- 코드 다이어그램이 기타/우쿨렐레 구분 없이 혼재되어 있다.
- 일본어 가사를 읽지 못해 노래를 따라 부르기 어렵다.
- 초급자에게는 Bm7, F#m 등 어려운 코드가 많아 진입 장벽이 높다.
- 악보만으로 리듬과 박자를 이해하기 어려워 MIDI/오디오 참조가 필요하다.

### 1.2 목적

단일 웹 애플리케이션에서 악보 검색, 코드 시각화, 가사 발음 변환, 난이도 조절, MIDI 연동 재생을 통합 제공함으로써 한국 초·중급 기타/우쿨렐레 학습자의 학습 경험을 개선한다.

### 1.3 성공 지표 (KPI)

| 지표 | 목표값 | 측정 방법 |
|------|--------|-----------|
| 악보 검색 성공률 | 80% 이상 | 검색 결과 반환 건수 / 전체 검색 건수 |
| 코드 다이어그램 렌더링 시간 | 1초 이내 | Lighthouse / Vercel Analytics |
| 가사 발음 변환 정확도 | 90% 이상 | 사용자 피드백 / 샘플 테스트셋 |
| 난이도 변환 코드 커버리지 | 주요 코드 100개 이상 | 코드 대체 사전 항목 수 |
| MIDI 재생 지연 | 200ms 이내 | Web Audio API latency 측정 |
| 월간 활성 사용자 (MAU) | 런칭 3개월 후 500명 | Vercel Analytics / Supabase 로그 |
| 악보 캐시 히트율 | 60% 이상 | Supabase 캐시 조회 로그 |

---

## 2. 사용자 스토리

### 2.1 악보 검색 (F01 관련)

```
AS A 기타 학습자
I WANT TO 곡 제목 또는 아티스트명을 검색하면 코드 악보를 자동으로 찾아서 보고 싶다
SO THAT 여러 사이트를 일일이 방문하지 않아도 된다

인수 기준:
- 검색창에 한국어 또는 영어 또는 일본어로 입력할 수 있다.
- 검색 결과가 3초 이내에 표시된다.
- 결과가 없을 경우 명확한 안내 메시지를 보여준다.
- 이미 캐싱된 곡은 외부 API 호출 없이 즉시 표시된다.
```

### 2.2 코드 다이어그램 전환 (F02 관련)

```
AS A 우쿨렐레 연주자
I WANT TO 악보의 코드 다이어그램을 우쿨렐레 버전으로 전환하고 싶다
SO THAT 기타용 악보를 우쿨렐레로도 바로 활용할 수 있다

인수 기준:
- 기타 / 우쿨렐레 전환 버튼이 화면 상단에 명확하게 존재한다.
- 전환 시 모든 코드 다이어그램이 즉시 업데이트된다.
- 코드명(예: C, Am, G7)은 변경되지 않고 다이어그램 핑거링만 변경된다.
```

### 2.3 일본어 발음 변환 (F03 관련)

```
AS A 일본어를 모르는 J-POP 팬
I WANT TO 일본어 가사 아래에 한국어 발음 표기를 보고 싶다
SO THAT 일본어를 몰라도 노래를 따라 부를 수 있다

인수 기준:
- 가사 표시 영역에 한국어 발음 표기 ON/OFF 토글이 있다.
- 히라가나/가타카나/한자 모두 처리한다.
- 발음 변환이 3초 이내에 완료된다.
```

### 2.4 난이도 선택 (F04 관련)

```
AS A 기타 초급자
I WANT TO 어려운 코드를 자동으로 쉬운 코드로 바꿔 보고 싶다
SO THAT 아직 배우지 못한 코드가 있어도 곡을 연주할 수 있다

인수 기준:
- 난이도 선택 UI(초급 / 중급 / 고급)가 있다.
- 초급 선택 시 바레코드(Bm, F 등)가 개방현 대체 코드로 자동 변환된다.
- 원본 코드명 옆에 대체 코드명이 표시된다.
- 코드 다이어그램도 대체 코드로 업데이트된다.
```

### 2.5 MIDI 연동 재생 (F05 관련)

```
AS A 기타 학습자
I WANT TO 악보의 특정 구절을 클릭하면 그 구간의 소리를 들을 수 있다
SO THAT 리듬과 박자를 귀로 확인하며 연습할 수 있다

인수 기준:
- 악보 구절(마디/섹션)을 클릭하면 해당 구간이 강조 표시된다.
- 재생/정지 버튼으로 해당 구간 MIDI를 제어한다.
- 재생 속도(BPM) 조절이 가능하다(50%~150%).
- 재생 중 현재 위치가 악보 위에 시각적으로 표시된다.
```

### 2.6 오디오 → MIDI 변환 (F06 관련)

```
AS A 기타 학습자
I WANT TO 내가 가진 음원 파일을 업로드해서 MIDI로 변환하고 싶다
SO THAT 악보가 없는 곡도 코드를 분석할 수 있다

인수 기준:
- MP3/WAV/OGG 파일 업로드를 지원한다(최대 20MB).
- 변환 진행 상태가 프로그레스 바로 표시된다.
- 변환 완료 후 MIDI 파일 다운로드 및 즉시 재생이 가능하다.
- 변환 오류 시 명확한 오류 메시지를 보여준다.
```

### 2.7 악보 저장 및 즐겨찾기 (F07 관련)

```
AS A 반복적으로 연습하는 사용자
I WANT TO 자주 보는 악보를 저장하고 나중에 다시 불러오고 싶다
SO THAT 매번 다시 검색하지 않아도 된다

인수 기준:
- 즐겨찾기 버튼(하트/별)을 클릭하면 Supabase에 저장된다.
- 저장된 악보는 '내 악보' 페이지에서 목록으로 확인한다.
- 비로그인 사용자는 로컬스토리지에 임시 저장하고, 로그인 시 동기화한다.
```

---

## 3. 기능 명세

### F01: 악보 검색 및 취합

#### 개요
사용자가 곡 제목(또는 아티스트명)을 입력하면 외부 악보 데이터 소스를 조회하고, 결과를 정규화하여 화면에 표시한다. 이미 캐싱된 경우 Supabase 캐시에서 즉시 반환한다.

#### 상세 동작 흐름

```
1. 사용자 검색어 입력 (한국어/영어/일본어)
2. API Route: GET /api/search?q={query}&instrument={guitar|ukulele}
3. Supabase `sheets` 테이블에서 캐시 조회
   - 캐시 히트: 캐시 데이터 반환 (External API 미호출)
   - 캐시 미스: 외부 API(Chordify API / 공개 데이터) 호출
4. 외부 응답 데이터 정규화 → SheetData 스키마로 변환
5. 정규화 데이터 Supabase `sheets` 테이블에 저장(캐싱)
6. 프론트엔드로 SheetData 응답
```

#### 입출력 인터페이스

```typescript
// Request
GET /api/search?q=string&instrument=guitar|ukulele&page=number

// Response
interface SearchResponse {
  results: SheetSummary[];
  total: number;
  cached: boolean;
}

interface SheetSummary {
  id: string;
  title: string;
  artist: string;
  key: string;
  bpm: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  source: string;
  thumbnailUrl?: string;
}
```

#### 제약 및 예외 처리
- 외부 스크래핑 금지. Chordify API 또는 공개 라이선스 데이터만 사용.
- 외부 API 호출 타임아웃: 5초. 초과 시 503 응답 및 사용자 안내.
- 검색어 XSS 방지: 서버 사이드 sanitize 처리.

---

### F02: 코드 다이어그램 시각화 (기타 / 우쿨렐레)

#### 개요
악보에 포함된 코드명을 파싱하여 기타 또는 우쿨렐레의 핑거링 다이어그램을 SVG로 렌더링한다. 사용자가 악기 종류를 전환하면 다이어그램이 즉시 업데이트된다.

#### 상세 동작 흐름

```
1. 악보 데이터에서 코드 배열 추출 (예: ["C", "Am", "F", "G"])
2. 선택된 악기 타입(guitar / ukulele)에 따라 핑거링 사전 조회
3. ChordJS 또는 Vexflow를 사용해 SVG 다이어그램 생성
4. 각 코드명 위치에 다이어그램 렌더링 (팝업 또는 인라인)
5. 악기 전환 버튼 클릭 시 2~4 재수행
```

#### 컴포넌트 구조

```
<ChordDiagram
  chordName="Am"
  instrument="guitar" | "ukulele"
  difficulty="beginner" | "intermediate" | "advanced"
/>
```

#### 코드 핑거링 데이터 구조

```typescript
interface ChordFingering {
  chordName: string;           // "Am"
  instrument: 'guitar' | 'ukulele';
  frets: number[];             // 각 현의 프렛 번호 (-1: 뮤트, 0: 개방)
  fingers: number[];           // 손가락 번호 (0~4)
  barres?: { fret: number; fromString: number; toString: number }[];
  baseFret?: number;           // 시작 프렛 (기본값 1)
}
```

#### 제약
- 렌더링 라이브러리: ChordJS(우선) 또는 Vexflow. SSR 환경에서 SVG 출력 가능한 라이브러리 선택.
- 미지원 코드는 코드명만 텍스트로 표시하고 다이어그램 없음을 명시.

---

### F03: 일본어 가사 → 한국어 발음 변환

#### 개요
악보의 일본어 가사(한자, 히라가나, 가타카나 혼용)를 분석하여 한국어 음독(발음) 표기로 변환한다. 번역이 아닌 발음 전사(transcription)를 목적으로 한다.

#### 상세 동작 흐름

```
1. 가사 텍스트 수신 (일본어 혼용 문자열)
2. kuroshiro + kuromoji로 텍스트 분석
   - 한자 → 히라가나 변환
   - 히라가나 → 한국어 발음 매핑 테이블 적용
3. 변환 결과: 원문 가사 + 한국어 발음 루비 텍스트 쌍 반환
4. 프론트엔드: <ruby> 태그 또는 별도 텍스트 레이어로 표시
```

#### API 인터페이스

```typescript
// Request
POST /api/lyrics/convert
Body: { lyrics: string[] }  // 줄 단위 가사 배열

// Response
interface LyricsConvertResponse {
  lines: {
    original: string;
    pronunciation: string;   // 한국어 발음 표기
    tokens: {
      surface: string;       // 원문
      reading: string;       // 히라가나 읽기
      korean: string;        // 한국어 발음
    }[];
  }[];
}
```

#### 한국어 발음 매핑 규칙 (주요 예시)

| 히라가나 | 한국어 발음 |
|---------|------------|
| あ행    | 아, 이, 우, 에, 오 |
| か행    | 카, 키, 쿠, 케, 코 |
| さ행    | 사, 시, 스, 세, 소 |
| た행    | 타, 치, 츠, 테, 토 |
| な행    | 나, 니, 누, 네, 노 |
| は행    | 하, 히, 후, 헤, 호 |
| ま행    | 마, 미, 무, 메, 모 |
| や행    | 야, -, 유, -, 요 |
| ら행    | 라, 리, 루, 레, 로 |
| わ행    | 와, -, -, -, 오 |

#### 제약
- kuroshiro는 브라우저 번들 크기가 크므로 API Route에서 서버 사이드 처리.
- 변환 결과는 Supabase `lyrics_cache` 테이블에 캐싱(곡 ID + 언어 키로 저장).
- 인터넷 연결 불필요(완전 서버 사이드 처리, 외부 API 불필요).

---

### F04: 난이도 선택 (코드 간소화)

#### 개요
사용자가 난이도(초급/중급/고급)를 선택하면, 악보의 코드가 해당 난이도에 맞는 대체 코드로 자동 변환된다. 초급은 바레코드를 개방현 코드로, 중급은 일부 확장 코드를 기본형으로 대체한다.

#### 난이도별 코드 대체 규칙

```typescript
// 코드 대체 사전 예시
const CHORD_SUBSTITUTION: Record<string, Record<Difficulty, string>> = {
  'F':   { beginner: 'Fmaj7', intermediate: 'F', advanced: 'F' },
  'Bm':  { beginner: 'Bm7',   intermediate: 'Bm', advanced: 'Bm' },
  'F#m': { beginner: 'F#m7',  intermediate: 'F#m', advanced: 'F#m' },
  'C#m': { beginner: 'C#m7',  intermediate: 'C#m', advanced: 'C#m' },
  'Bb':  { beginner: 'Bb(open)', intermediate: 'Bb', advanced: 'Bb' },
  // ... 100개 이상 코드 대체 사전
};

type Difficulty = 'beginner' | 'intermediate' | 'advanced';
```

#### 동작 흐름

```
1. 사용자가 난이도 선택 UI(드롭다운 또는 버튼 그룹)에서 선택
2. 현재 악보의 코드 배열을 CHORD_SUBSTITUTION 사전과 대조
3. 대체 가능한 코드는 대체 코드로 치환
4. 원본 코드명과 대체 코드명을 함께 표시 (예: "Bm → Bm7")
5. 코드 다이어그램도 대체 코드 핑거링으로 업데이트
```

#### UI 규칙
- 대체된 코드는 시각적으로 구분(다른 색상 또는 뱃지 표시).
- '원본으로 복구' 버튼 제공.
- 난이도 전환은 클라이언트 사이드에서 즉시 처리(API 호출 없음).

---

### F05: MIDI 연동 재생 (구절 선택 → 재생)

#### 개요
악보와 연동된 MIDI 데이터를 Tone.js를 통해 Web Audio API로 재생한다. 사용자가 특정 악보 구절(섹션/마디)을 선택하면 해당 구간만 재생한다.

#### 상세 동작 흐름

```
1. 악보 로드 시 연관 MIDI 파일 URL을 Supabase에서 조회
   - 없는 경우: MIDI 없음 안내 또는 오디오→MIDI 변환 유도(F06)
2. @tonejs/midi로 MIDI 파일 파싱 → 트랙/마디/타이밍 데이터 추출
3. 사용자가 악보 구절 클릭 → 해당 마디의 startTick, endTick 계산
4. Tone.js Transport로 해당 구간 재생
5. 재생 중 현재 위치를 악보 위에 커서/하이라이트로 표시
6. 재생/정지/반복 버튼 및 BPM 슬라이더 제공
```

#### 컴포넌트 인터페이스

```typescript
interface MidiPlayerProps {
  midiUrl: string;
  sections: SheetSection[];    // 악보 섹션 목록
  selectedSection?: number;    // 선택된 섹션 인덱스
  bpm: number;                 // 원본 BPM
  onSectionChange: (index: number) => void;
}

interface SheetSection {
  index: number;
  label: string;          // "Verse 1", "Chorus" 등
  startTick: number;
  endTick: number;
}
```

#### 제약
- 브라우저 오토플레이 정책: 사용자 인터랙션(클릭) 이후에만 AudioContext 활성화.
- MIDI 파일은 Supabase Storage에 저장(최대 5MB).
- Tone.js Transport 공유: 복수 재생 방지를 위해 전역 싱글턴 패턴 사용.

---

### F06: 오디오 → MIDI 변환

#### 개요
사용자가 업로드한 오디오 파일(MP3/WAV/OGG)을 MIDI로 변환한다. 클라이언트 사이드 WASM(basic-pitch)으로 우선 처리하고, WASM 지원 불가 환경에서는 Supabase Edge Function으로 폴백한다.

#### 상세 동작 흐름

```
1. 사용자가 오디오 파일 업로드 (드래그앤드롭 또는 파일 선택)
2. 파일 유효성 검사: 형식(MP3/WAV/OGG), 크기(≤20MB), 길이(≤10분)
3. 클라이언트 사이드 처리 시도:
   a. basic-pitch WASM 모듈 로드
   b. 오디오 디코딩 → 멜로디/코드 분석
   c. MIDI 이벤트 생성
4. WASM 처리 실패 시 폴백:
   a. 오디오 파일 → Supabase Storage 업로드
   b. Supabase Edge Function 호출 (Python basic-pitch)
   c. 변환 완료 후 MIDI URL Webhook 수신
5. 변환된 MIDI 파일 Supabase Storage에 저장
6. 사용자에게 다운로드 링크 및 즉시 재생 옵션 제공
```

#### API 인터페이스 (Edge Function 폴백)

```typescript
// Request
POST /api/audio-to-midi
Content-Type: multipart/form-data
Body: { file: File, songId?: string }

// Response (즉시)
{ jobId: string, status: 'processing' }

// Webhook (완료 시)
POST /api/audio-to-midi/webhook
Body: { jobId: string, midiUrl: string, status: 'done' | 'error', error?: string }
```

#### 파일 제한
| 항목 | 제한값 |
|------|--------|
| 지원 형식 | MP3, WAV, OGG |
| 최대 크기 | 20MB |
| 최대 길이 | 10분 |
| 동시 처리 | 사용자당 1건 |

---

### F07: 악보 저장 / 캐싱 (Supabase)

#### 개요
검색된 악보 데이터를 Supabase PostgreSQL에 캐싱하여 반복 외부 API 호출을 방지하고, 사용자의 즐겨찾기/저장 기능을 제공한다.

#### 캐싱 정책

| 데이터 유형 | 캐시 TTL | 저장소 |
|------------|---------|--------|
| 악보 메타데이터 | 7일 | Supabase `sheets` 테이블 |
| 가사 발음 변환 | 30일 | Supabase `lyrics_cache` 테이블 |
| MIDI 파일 | 영구(명시적 삭제 전) | Supabase Storage |
| 변환된 오디오→MIDI | 7일 | Supabase Storage |

#### 사용자 저장 기능

```typescript
// 즐겨찾기 추가
POST /api/favorites
Body: { sheetId: string }

// 즐겨찾기 목록 조회
GET /api/favorites?userId=string&page=number

// 즐겨찾기 삭제
DELETE /api/favorites/:sheetId
```

#### 비로그인 사용자 처리
- localStorage에 최대 10개 악보 ID 임시 저장.
- 로그인 시 localStorage 데이터를 Supabase로 마이그레이션.
- 마이그레이션 후 localStorage 클리어.

---

## 4. 데이터 모델

### 4.1 Supabase 테이블 구조

#### `sheets` (악보 캐시)

```sql
CREATE TABLE sheets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT NOT NULL,
  artist        TEXT NOT NULL,
  source        TEXT NOT NULL,           -- 'chordify' | 'manual'
  source_url    TEXT,
  key           VARCHAR(10),             -- 'C', 'Am', etc.
  bpm           INTEGER,
  time_signature VARCHAR(10),            -- '4/4', '3/4', etc.
  difficulty    TEXT CHECK (difficulty IN ('beginner','intermediate','advanced')),
  instrument    TEXT CHECK (instrument IN ('guitar','ukulele','both')),
  sheet_data    JSONB NOT NULL,          -- 정규화된 악보 JSON
  midi_url      TEXT,                    -- Supabase Storage URL
  cached_at     TIMESTAMPTZ DEFAULT NOW(),
  expires_at    TIMESTAMPTZ,
  play_count    INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sheets_title ON sheets USING GIN (to_tsvector('simple', title));
CREATE INDEX idx_sheets_artist ON sheets (artist);
CREATE INDEX idx_sheets_expires ON sheets (expires_at);
```

#### `lyrics_cache` (가사 발음 캐시)

```sql
CREATE TABLE lyrics_cache (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_id      UUID REFERENCES sheets(id) ON DELETE CASCADE,
  original      TEXT NOT NULL,           -- 원본 일본어 가사
  converted     JSONB NOT NULL,          -- 변환 결과 JSON (LyricsConvertResponse)
  language_from TEXT DEFAULT 'ja',
  language_to   TEXT DEFAULT 'ko',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  expires_at    TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
  UNIQUE (sheet_id, language_from, language_to)
);
```

#### `users` (사용자)

```sql
-- Supabase Auth와 연동. auth.users를 참조하는 profiles 테이블 사용
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  TEXT,
  preferred_instrument TEXT CHECK (preferred_instrument IN ('guitar','ukulele')),
  preferred_difficulty TEXT CHECK (preferred_difficulty IN ('beginner','intermediate','advanced')),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

#### `favorites` (즐겨찾기)

```sql
CREATE TABLE favorites (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES profiles(id) ON DELETE CASCADE,
  sheet_id      UUID REFERENCES sheets(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, sheet_id)
);

CREATE INDEX idx_favorites_user ON favorites (user_id);
```

#### `audio_jobs` (오디오→MIDI 변환 작업)

```sql
CREATE TABLE audio_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status        TEXT CHECK (status IN ('pending','processing','done','error')) DEFAULT 'pending',
  audio_url     TEXT NOT NULL,           -- Supabase Storage 업로드 경로
  midi_url      TEXT,                    -- 변환 완료 시 MIDI Storage 경로
  error_message TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

### 4.2 Supabase Storage 버킷

| 버킷명 | 용도 | 공개 여부 | 파일 크기 제한 |
|--------|------|-----------|--------------|
| `midi-files` | MIDI 파일 저장 | 공개(read) | 5MB |
| `audio-uploads` | 사용자 업로드 오디오 | 비공개 | 20MB |
| `converted-midi` | 변환된 MIDI | 비공개(서명 URL) | 5MB |

### 4.3 정규화된 악보 JSON 스키마 (`sheet_data`)

```typescript
interface SheetData {
  sections: SheetSection[];
  chords: string[];           // 악보에 등장하는 전체 코드 목록
  lyrics?: LyricLine[];
}

interface SheetSection {
  index: number;
  label: string;              // "Intro", "Verse 1", "Chorus"
  measures: Measure[];
  startTick: number;
  endTick: number;
}

interface Measure {
  index: number;
  beats: Beat[];
}

interface Beat {
  position: number;           // tick 단위
  chord?: string;             // 코드명
  lyric?: string;             // 해당 박자의 가사
}

interface LyricLine {
  sectionIndex: number;
  text: string;               // 원본 일본어
  pronunciation?: string;     // 한국어 발음 (변환 후)
}
```

---

## 5. 비기능 요구사항

### 5.1 성능

| 항목 | 요구사항 |
|------|---------|
| 초기 페이지 로드 (LCP) | 2.5초 이내 (Vercel Edge Network 기준) |
| 검색 응답 시간 (캐시 히트) | 500ms 이내 |
| 검색 응답 시간 (캐시 미스, 외부 API) | 5초 이내 |
| 코드 다이어그램 렌더링 | 1초 이내 |
| 가사 발음 변환 | 3초 이내 |
| MIDI 재생 시작 지연 | 200ms 이내 |
| 오디오→MIDI 변환 (WASM) | 파일 길이의 50% 이내 (예: 3분 곡 → 90초 이내) |
| Lighthouse 성능 점수 | 80점 이상 |

### 5.2 보안

| 항목 | 요구사항 |
|------|---------|
| 인증 | Supabase Auth (이메일/소셜 로그인) |
| API 인가 | Supabase RLS(Row Level Security) 정책 적용 |
| 입력 검증 | 서버 사이드 Zod 스키마 검증 |
| XSS 방지 | DOMPurify + Next.js 자동 이스케이프 |
| CSRF 방지 | Next.js API Route 기본 보호 + SameSite 쿠키 |
| 파일 업로드 보안 | MIME 타입 검증, 파일 크기 제한, 바이러스 스캔 미적용(MVP 제외) |
| 환경변수 관리 | Vercel 환경변수로 관리, .env 파일 git 제외 |
| 외부 API 키 노출 방지 | 모든 외부 API 호출은 서버 사이드(API Route)에서만 수행 |
| Rate Limiting | Vercel Edge Middleware로 IP별 분당 30회 제한 |

### 5.3 접근성 (Accessibility)

| 항목 | 기준 |
|------|------|
| WCAG 준수 수준 | WCAG 2.1 Level AA |
| 키보드 내비게이션 | 모든 주요 기능 키보드로 조작 가능 |
| 스크린 리더 지원 | ARIA 레이블, role 속성 적용 |
| 색상 대비 | 최소 4.5:1 (텍스트 기준) |
| 오디오 재생 | 자막/가사 연동으로 청각 장애인 지원 |
| 폰트 크기 | 최소 16px, 사용자 브라우저 설정 존중 |

### 5.4 브라우저 지원

| 브라우저 | 최소 버전 | 비고 |
|---------|---------|------|
| Chrome | 최신 -2 | 권장 브라우저 |
| Firefox | 최신 -2 | |
| Safari | 최신 -2 | Web Audio API 제한 주의 |
| Edge | 최신 -2 | |
| Chrome (Mobile) | 최신 -2 | 모바일 반응형 |
| Safari (iOS) | iOS 16 이상 | AudioContext 제한 주의 |

### 5.5 가용성 및 운영

| 항목 | 요구사항 |
|------|---------|
| 배포 환경 | Vercel (Serverless + Edge) |
| 목표 업타임 | 99.5% (Vercel SLA 기반) |
| 자동 배포 | GitHub main 브랜치 Push → Vercel 자동 배포 |
| 롤백 | Vercel 배포 이력을 통한 즉시 롤백 |
| 모니터링 | Vercel Analytics + Supabase Dashboard |
| 오류 추적 | Sentry 연동 (선택) |

---

## 6. 기술 의존성 및 외부 API 목록

### 6.1 프론트엔드 의존성

| 패키지 | 버전(목표) | 용도 | 라이선스 |
|--------|-----------|------|---------|
| next | 14.x | 앱 프레임워크 | MIT |
| react | 18.x | UI 라이브러리 | MIT |
| typescript | 5.x | 타입 안전성 | Apache-2.0 |
| tailwindcss | 3.x | 스타일링 | MIT |
| tone | 14.x | MIDI/오디오 재생 | MIT |
| @tonejs/midi | 2.x | MIDI 파싱 | MIT |
| chordjs | 최신 | 코드 다이어그램 렌더링 | MIT |
| vexflow | 4.x | 악보/코드 다이어그램 (대안) | MIT |
| dompurify | 3.x | XSS 방지 | Apache-2.0 |
| zod | 3.x | 스키마 검증 | MIT |
| zustand | 4.x | 클라이언트 상태 관리 | MIT |
| react-query | 5.x | 서버 상태 / 캐싱 | MIT |
| basic-pitch (WASM) | 최신 | 오디오→MIDI 변환 (클라이언트) | Apache-2.0 |

### 6.2 백엔드 의존성

| 패키지 | 버전(목표) | 용도 | 라이선스 |
|--------|-----------|------|---------|
| @supabase/supabase-js | 2.x | DB/Auth/Storage 클라이언트 | MIT |
| kuroshiro | 1.x | 일본어 형태소 분석 | MIT |
| kuromoji | 0.1.x | 일본어 사전 (kuroshiro 의존성) | Apache-2.0 |
| @vercel/edge | 최신 | Edge Middleware | MIT |

### 6.3 외부 API 및 서비스

| 서비스 | 용도 | 인증 방식 | 비용 | 대안 |
|--------|------|---------|------|------|
| Chordify API | 악보 데이터 수집 | API Key | 유료(플랜 확인 필요) | Ultimate Guitar (스크래핑 법적 리스크), 공개 MIDI 데이터셋 |
| Supabase | DB, Auth, Storage, Edge Functions | Anon Key / Service Role Key | 무료 플랜(500MB DB, 1GB Storage) | Firebase, PlanetScale |
| Vercel | 배포, Edge Middleware | 프로젝트 연동 | 무료 플랜 우선 | Netlify, AWS Amplify |
| Spotify basic-pitch | 오디오→MIDI 변환 엔진 | 오픈소스(WASM) | 무료 | CREPE, Omnizart |

### 6.4 개발 도구

| 도구 | 용도 |
|------|------|
| ESLint + Prettier | 코드 품질 및 포맷 |
| Husky + lint-staged | Pre-commit 훅 |
| Jest + React Testing Library | 단위/통합 테스트 |
| Playwright | E2E 테스트 |
| Storybook | 컴포넌트 문서화 (선택) |

---

## 7. 구현 우선순위 (MoSCoW)

### Must Have (P0 - MVP 필수)

| ID | 기능 | 담당 | 예상 소요 |
|----|------|------|---------|
| F01 | 악보 검색 및 취합 (캐시 포함) | backend-dev + frontend-dev | 2주 |
| F02 | 코드 다이어그램 시각화 (기타/우쿨렐레) | frontend-dev | 1주 |
| F03 | 일본어 가사 → 한국어 발음 변환 | backend-dev + frontend-dev | 1주 |
| F04 | 난이도 선택 및 코드 간소화 | frontend-dev | 1주 |
| F05 | MIDI 연동 재생 (구절 선택) | frontend-dev | 1.5주 |
| F07 | 악보 캐싱 (Supabase) | backend-dev | 0.5주 |

### Should Have (P1 - 출시 후 1스프린트 내)

| ID | 기능 | 담당 | 예상 소요 |
|----|------|------|---------|
| F06 | 오디오 → MIDI 변환 (WASM 우선) | frontend-dev + backend-dev | 2주 |
| F07-ext | 사용자 즐겨찾기 / 저장 기능 | backend-dev + frontend-dev | 1주 |
| - | 사용자 인증 (Supabase Auth) | backend-dev | 0.5주 |

### Could Have (P2 - 로드맵)

| ID | 기능 | 비고 |
|----|------|------|
| - | 악보 PDF/인쇄 내보내기 | react-pdf 또는 브라우저 print |
| - | 사용자 커스텀 코드 수정 | 악보 편집 기능 |
| - | 소셜 공유 (악보 링크 공유) | OG Tag 메타 설정 |
| - | 다크 모드 | Tailwind dark: 클래스 |
| - | PWA (오프라인 악보 캐시) | next-pwa |

### Won't Have (이번 버전 제외)

| 기능 | 제외 이유 |
|------|---------|
| 악보 자동 생성 (AI 작곡) | 범위 초과 |
| 실시간 협업 편집 | 복잡도 과다 |
| 모바일 앱 (iOS/Android) | 웹 우선 전략 |
| 외부 악보 스크래핑 | 법적 리스크 |

---

### 구현 단계별 마일스톤

```
Phase 1 (Week 1-2): 기반 구축
  - Next.js 14 프로젝트 초기화 (TypeScript strict)
  - Supabase 프로젝트 생성 및 테이블 마이그레이션
  - Vercel 배포 파이프라인 설정
  - F01: 악보 검색 API + Supabase 캐싱

Phase 2 (Week 3-4): 핵심 기능
  - F02: 코드 다이어그램 컴포넌트
  - F03: 가사 발음 변환 API
  - F04: 난이도 선택 UI + 코드 대체 로직

Phase 3 (Week 5-6): 미디어 기능
  - F05: MIDI 재생 플레이어
  - F07: 사용자 인증 + 즐겨찾기

Phase 4 (Week 7-8): 고급 기능 + QA
  - F06: 오디오→MIDI 변환
  - E2E 테스트 (Playwright)
  - 성능 최적화 (Lighthouse 80+)
  - 보안 점검
```

---

> 문서 버전: 1.0
> 최종 업데이트: 2026-02-22
> 다음 검토 시점: Phase 1 완료 후
