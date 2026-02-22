# QA 보고서 (Quality Assurance Report)
> 기타/우쿨렐레 코드 악보 웹 애플리케이션
> 작성: qa-engineer | 날짜: 2026-02-22 | 버전: 1.0

---

## 목차

1. [수용 기준 검증 (PRD 기준)](#1-수용-기준-검증-prd-기준)
2. [테스트 케이스 목록](#2-테스트-케이스-목록)
3. [발견된 이슈](#3-발견된-이슈)
4. [개선 권고사항](#4-개선-권고사항)
5. [테스트 커버리지 현황](#5-테스트-커버리지-현황)

---

## 1. 수용 기준 검증 (PRD 기준)

### 판정 기준

| 판정 | 설명 |
|------|------|
| PASS | 수용 기준을 코드 레벨에서 충족 |
| PARTIAL | 일부 충족, 미비 사항 존재 |
| FAIL | 수용 기준 미충족 |
| N/A | 해당 없음 (빌드 범위 외) |

---

### F01: 악보 검색 및 취합

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| 검색창에 한국어/영어/일본어 입력 가능 | PASS | `SearchQuerySchema`에서 `z.string().min(1).max(200)` 적용, 언어 제한 없음 |
| 검색 결과 3초 이내 표시 | PARTIAL | 캐시 히트 시 500ms 목표 구조 설계됨. 외부 API 타임아웃은 5초로 설정되어 있으나 실제 응답 시간 측정 불가 (테스트 없음) |
| 결과 없을 시 명확한 안내 메시지 | PARTIAL | API는 빈 배열 반환 구조를 갖추고 있으나 프론트엔드(`page.tsx`) 검색 결과 없음 UI 미확인 |
| 캐싱된 곡은 외부 API 호출 없이 즉시 표시 | PASS | `searchCache()` 우선 조회 후 캐시 히트 시 즉시 반환 로직 구현됨 (`route.ts` L230) |

**F01 종합: PARTIAL**

---

### F02: 코드 다이어그램 시각화 (기타 / 우쿨렐레)

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| 기타/우쿨렐레 전환 버튼이 화면 상단에 명확하게 존재 | PARTIAL | UX 명세에는 설정 패널 명시됨. `InstrumentToggle` 컴포넌트 존재 확인되나 실제 렌더링 위치 UI 테스트 필요 |
| 전환 시 모든 코드 다이어그램이 즉시 업데이트 | PARTIAL | `chord-db.ts`에 핑거링 DB 존재. 클라이언트 상태 관리(Zustand) 구조 확인되나 실제 즉시성 E2E 테스트 필요 |
| 코드명 변경 없이 다이어그램 핑거링만 변경 | PASS | `ChordDiagram` 컴포넌트 인터페이스 명세에서 `chordName`과 `instrument`가 분리 관리됨 |

**F02 종합: PARTIAL**

---

### F03: 일본어 가사 → 한국어 발음 변환

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| 한국어 발음 표기 ON/OFF 토글 존재 | PARTIAL | UX 명세에 `LyricsDisplay` 컴포넌트의 `showPronunciation` prop 정의됨. 실제 UI 검증 필요 |
| 히라가나/가타카나/한자 모두 처리 | PARTIAL | 히라가나: `HIRAGANA_TO_KOREAN` 테이블로 처리됨. 가타카나: `katakanaToHiragana()` 변환 후 처리됨. 한자: kuroshiro 의존, kuroshiro 실패 시 fallback이 한자를 원문 그대로 출력하여 발음 변환 불가 |
| 발음 변환 3초 이내 완료 | PARTIAL | 성능 측정 테스트 없음. kuroshiro 초기화 cold start 시 3초 초과 가능성 있음 |

**F03 종합: PARTIAL**

---

### F04: 난이도 선택 (코드 간소화)

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| 난이도 선택 UI (초급/중급/고급) 존재 | PARTIAL | UX 명세에 `DifficultyPanel` 컴포넌트 정의됨. 실제 UI 검증 필요 |
| 초급 선택 시 바레코드가 개방현 대체 코드로 변환 | PASS | `CHORD_SUBSTITUTION_MAP`에 F→Fmaj7, Bm→Bm7 등 바레코드 대체 규칙 구현됨 (`chord-simplifier.ts`) |
| 원본 코드명 옆에 대체 코드명 표시 | PARTIAL | `ChordConversionResult.original` + `converted` 반환 구조 확인. 실제 UI 렌더링 테스트 필요 |
| 코드 다이어그램도 대체 코드로 업데이트 | PARTIAL | `/api/convert/chord` 응답에 `fingering` 포함됨. 프론트엔드 연동 테스트 필요 |
| 난이도 변환 코드 커버리지 100개 이상 | FAIL | `CHORD_SUBSTITUTION_MAP`에 약 70개 항목 구현됨 (PRD 목표치 100개 미달) |

**F04 종합: PARTIAL**

---

### F05: MIDI 연동 재생

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| 악보 구절 클릭 시 해당 구간 강조 표시 | PARTIAL | UX 명세에 `LyricsDisplay.currentTick` 기반 하이라이트 정의됨. E2E 테스트 없음 |
| 재생/정지 버튼으로 MIDI 제어 | PARTIAL | `useMidiPlayer` 훅 존재 확인. Tone.js 연동 실제 동작 테스트 없음 |
| 재생 속도(BPM) 조절 가능 (50%~150%) | PARTIAL | UX 명세에 `playbackRate: 0.5~1.5` 정의됨. 코드 구현 확인 필요 |
| 재생 중 현재 위치 시각적 표시 | PARTIAL | `onTickUpdate` 콜백 구조 존재. 실제 MIDI 파일 없이는 테스트 불가 |

**F05 종합: PARTIAL** (MIDI 파일 데이터 없이 완전한 검증 불가)

---

### F06: 오디오 → MIDI 변환

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| MP3/WAV/OGG 파일 업로드 지원 (최대 20MB) | PASS | `validateAudioFile()`에서 MIME 타입, 확장자, 크기(20MB) 검증 구현됨 |
| 변환 진행 상태 프로그레스 바 표시 | PARTIAL | UX 명세에 정의됨. 실제 클라이언트 WASM 진행률 연동 테스트 없음 |
| 변환 완료 후 MIDI 다운로드 및 즉시 재생 | PARTIAL | 작업 ID 반환(202) + webhook 수신 구조 구현됨. 실제 변환 엔진(basic-pitch) 미연동 상태 |
| 변환 오류 시 명확한 오류 메시지 | PARTIAL | API 에러 응답 구조 정의됨. 실제 변환 실패 시나리오 테스트 없음 |

**F06 종합: PARTIAL** (basic-pitch WASM 실제 연동 미확인)

---

### F07: 악보 저장 및 즐겨찾기

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| 즐겨찾기 버튼 클릭 시 Supabase 저장 | PASS | `POST /api/favorites` 구현됨, 인증 확인 및 중복 방지(409) 처리됨 |
| 저장된 악보 '내 악보' 페이지 목록 확인 | PARTIAL | `GET /api/favorites` 구현됨. `/my` 페이지(favorites 페이지) 빌드 확인됨. 실제 UI 테스트 필요 |
| 비로그인 시 로컬스토리지 임시 저장 및 로그인 시 동기화 | FAIL | API 레벨에서 비로그인 처리 없음 (401 반환만). 로컬스토리지 임시 저장 로직 및 동기화 로직 미구현 확인 |

**F07 종합: PARTIAL**

---

### 수용 기준 검증 요약

| 기능 | 판정 | 비고 |
|------|------|------|
| F01: 악보 검색 및 취합 | PARTIAL | 검색 결과 없음 UI 미확인 |
| F02: 코드 다이어그램 시각화 | PARTIAL | E2E 즉시 전환 테스트 필요 |
| F03: 일본어 발음 변환 | PARTIAL | 한자 fallback 미처리, cold start 성능 우려 |
| F04: 난이도 선택 | PARTIAL | 코드 커버리지 100개 미달 (약 70개) |
| F05: MIDI 연동 재생 | PARTIAL | MIDI 파일 없이 검증 불가 |
| F06: 오디오→MIDI 변환 | PARTIAL | basic-pitch WASM 실제 연동 미확인 |
| F07: 악보 저장/즐겨찾기 | PARTIAL | 비로그인 로컬스토리지 동기화 미구현 |

---

## 2. 테스트 케이스 목록

### TC-F01: 악보 검색 API

#### Happy Path

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F01-01 | 캐시 히트 검색 | `GET /api/search?q=YOASOBI` | 200, `cached: true`, 결과 목록 반환 |
| TC-F01-02 | 캐시 미스 - 외부 API 호출 | `GET /api/search?q=신규곡` | 200, `cached: false`, 결과 DB 저장 후 반환 |
| TC-F01-03 | 일본어 검색어 | `GET /api/search?q=夜に駆ける` | 200, 정상 결과 반환 |
| TC-F01-04 | 악기 필터 적용 | `GET /api/search?q=YOASOBI&instrument=ukulele` | 200, ukulele 결과 반환 |
| TC-F01-05 | 페이지네이션 | `GET /api/search?q=YOASOBI&page=2&limit=5` | 200, 페이지 2 결과 반환 |

#### Edge Case

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F01-06 | 검색어 누락 | `GET /api/search` | 400, `"q parameter is required"` |
| TC-F01-07 | 외부 API 타임아웃 | 5초 이상 응답 없음 시뮬레이션 | 503, `"External API timeout. Please try again."` |
| TC-F01-08 | 빈 검색 결과 | `GET /api/search?q=존재하지않는곡명1234xyz` | 200, `results: []`, `total: 0` |
| TC-F01-09 | SQL 인젝션 시도 | `GET /api/search?q='; DROP TABLE sheets;--` | 400 또는 sanitize 후 정상 처리 |
| TC-F01-10 | XSS 시도 | `GET /api/search?q=<script>alert(1)</script>` | sanitize 후 정상 처리, 스크립트 미실행 |
| TC-F01-11 | 검색어 최대 길이 초과 | `q` 201자 이상 | 400, VALIDATION_ERROR |
| TC-F01-12 | limit 최대값 초과 | `limit=51` | 400 또는 50으로 클램프 |
| TC-F01-13 | 만료된 캐시 무시 | `expires_at` 과거인 레코드 | 캐시 미스로 처리, 외부 API 호출 |

---

### TC-F02: 코드 다이어그램 전환

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F02-01 | 기타 다이어그램 렌더링 | `instrument=guitar`, chord=Am | Am 기타 SVG 다이어그램 표시 |
| TC-F02-02 | 우쿨렐레 다이어그램 전환 | `instrument` 변경: guitar→ukulele | 모든 다이어그램이 GCEA 4현으로 즉시 전환 |
| TC-F02-03 | 코드명 불변 확인 | 전환 전후 코드명 확인 | "Am"은 전환 후에도 "Am" 유지 |
| TC-F02-04 | 미지원 코드 처리 | chord=Aaug/Eb7 등 DB 미등록 코드 | "다이어그램 없음" 텍스트 표시, 에러 없음 |
| TC-F02-05 | 전환 속도 | instrument toggle 클릭 | 1초 이내 전체 다이어그램 재렌더링 완료 |

---

### TC-F03: 일본어 발음 변환 API

#### Happy Path

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F03-01 | 히라가나 변환 | `lyrics: ["ありがとう"]` | `pronunciation: "아리가토우"` |
| TC-F03-02 | 가타카나 변환 | `lyrics: ["アリガトウ"]` | `pronunciation: "아리가토우"` |
| TC-F03-03 | 한자 포함 변환 | `lyrics: ["夜に駆ける"]` | `pronunciation: "요루니카케루"` (kuroshiro 정상 시) |
| TC-F03-04 | 캐시 히트 조회 | `sheetId` 포함, 이전 변환 데이터 있음 | `cached: true`, DB에서 즉시 반환 |
| TC-F03-05 | 비일본어 문자열 처리 | `lyrics: ["Hello World"]` | `pronunciation: "Hello World"` (원문 그대로) |

#### Edge Case

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F03-06 | 빈 가사 배열 | `lyrics: []` | 400, `"lyrics array must not be empty"` |
| TC-F03-07 | 200줄 초과 | `lyrics` 201개 항목 | 400, `"Maximum 200 lines allowed"` |
| TC-F03-08 | 한 줄 500자 초과 | 501자 문자열 | 400, VALIDATION_ERROR |
| TC-F03-09 | 혼합 문자 (한자+히라가나+영문) | `lyrics: ["夜にRunしてる"]` | 혼합 처리, 영문 그대로 유지 |
| TC-F03-10 | kuroshiro 초기화 실패 시 fallback | 모듈 로드 실패 시뮬레이션 | fallback tokenizer로 처리, 에러 없이 응답 |
| TC-F03-11 | 빈 문자열 줄 포함 | `lyrics: ["", "ありがとう"]` | 빈 줄은 빈 결과, 다른 줄 정상 처리 |

---

### TC-F04: 코드 난이도 변환 API

#### Happy Path

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F04-01 | 초급 바레코드 변환 | `chords: ["F", "Bm"], difficulty: "beginner"` | F→Fmaj7, Bm→Bm7 |
| TC-F04-02 | 고급 원본 유지 | `chords: ["F", "Bm"], difficulty: "advanced"` | F→F, Bm→Bm (변환 없음) |
| TC-F04-03 | 사전에 없는 코드 fallback | `chords: ["Xmaj7"], difficulty: "beginner"` | fallback 규칙으로 "X" 반환 |
| TC-F04-04 | 핑거링 포함 응답 | `instrument: "guitar"` 포함 | `fingering` 데이터 포함 |

#### Edge Case

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F04-05 | 빈 코드 배열 | `chords: []` | 400, VALIDATION_ERROR |
| TC-F04-06 | 500개 초과 코드 | `chords` 501개 | 400, VALIDATION_ERROR |
| TC-F04-07 | 잘못된 난이도 | `difficulty: "expert"` | 400, VALIDATION_ERROR |
| TC-F04-08 | 20자 초과 코드명 | `chords: ["VeryLongChordNameHere123"]` | 400, VALIDATION_ERROR |

---

### TC-F05: MIDI 재생

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F05-01 | MIDI 파일 있는 악보 재생 | midiUrl 유효한 악보 | MIDI 로드 후 재생 시작 (200ms 이내) |
| TC-F05-02 | 섹션 클릭 → 해당 구간 재생 | Chorus 섹션 클릭 | startTick으로 이동 후 재생 |
| TC-F05-03 | BPM 슬라이더 조절 | BPM 60~200 범위 내 조절 | 실시간 재생 속도 변경 |
| TC-F05-04 | MIDI 없는 악보 | midiUrl=null | 안내 메시지 표시, 변환 페이지 링크 표시 |
| TC-F05-05 | 중복 재생 방지 | 재생 중 다른 섹션 클릭 | 기존 재생 중지 후 새 구간 시작 |

---

### TC-F06: 오디오 → MIDI 변환 API

#### Happy Path

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F06-01 | MP3 파일 업로드 | 유효한 MP3, 10MB | 202, jobId 반환 |
| TC-F06-02 | WAV 파일 업로드 | 유효한 WAV, 5MB | 202, jobId 반환 |
| TC-F06-03 | OGG 파일 업로드 | 유효한 OGG, 15MB | 202, jobId 반환 |
| TC-F06-04 | 작업 상태 폴링 | `GET /api/convert/audio-to-midi/{jobId}` | 200, status 반환 |
| TC-F06-05 | 작업 완료 webhook | `PATCH /api/convert/audio-to-midi` | DB 업데이트 후 success 반환 |

#### Edge Case

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F06-06 | 파일 없음 | file 필드 누락 | 400, `"Audio file is required"` |
| TC-F06-07 | 지원 안되는 형식 | .flac 파일 | 400, `"Only MP3, WAV, OGG files are supported"` |
| TC-F06-08 | 20MB 초과 | 21MB 파일 | 400, 파일 크기 초과 오류 |
| TC-F06-09 | 빈 파일 | 0바이트 파일 | 400, `"Audio file is empty"` |
| TC-F06-10 | 동시 작업 제한 | 진행 중인 작업 있을 때 재요청 | 429, `"A conversion job is already in progress"` |
| TC-F06-11 | 잘못된 Content-Type | application/json으로 전송 | 400, Content-Type 오류 |
| TC-F06-12 | 비인증 사용자 업로드 | 로그인 안한 상태 | 202 (익명 경로로 저장), 동시 작업 제한 없음 |

---

### TC-F07: 즐겨찾기 API

#### Happy Path

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F07-01 | 즐겨찾기 추가 | 인증된 사용자, 유효한 sheetId | 201, favoriteResponse 반환 |
| TC-F07-02 | 즐겨찾기 목록 조회 | 인증된 사용자 | 200, 페이지네이션 목록 반환 |
| TC-F07-03 | 즐겨찾기 삭제 | `DELETE /api/favorites/{sheetId}` | 200, `{success: true}` |
| TC-F07-04 | 페이지네이션 | `page=2&limit=5` | 2페이지 목록 반환 |

#### Edge Case

| ID | 시나리오 | 입력 | 기대 결과 |
|----|---------|------|---------|
| TC-F07-05 | 비인증 즐겨찾기 추가 | 로그인 안한 상태 | 401, `"Authentication required"` |
| TC-F07-06 | 이미 즐겨찾기된 악보 재추가 | 동일 sheetId 재전송 | 409, `"Sheet is already in favorites"` |
| TC-F07-07 | 존재하지 않는 악보 즐겨찾기 | 없는 sheetId | 404, `"Sheet not found"` |
| TC-F07-08 | 잘못된 UUID 형식 | `sheetId: "not-a-uuid"` | 400, VALIDATION_ERROR |
| TC-F07-09 | 즐겨찾기 없는 사용자 목록 조회 | 즐겨찾기 0건 | 200, `data: []`, `total: 0` |

---

## 3. 발견된 이슈

### 3.1 심각도 분류

| 심각도 | 설명 |
|--------|------|
| CRITICAL | 서비스 중단 또는 데이터 손실 가능 |
| HIGH | 주요 기능 동작 불가 |
| MEDIUM | 기능 일부 불완전, 우회 가능 |
| LOW | UX/UI 불일치, 사소한 불편 |

---

### ISS-001 [HIGH] F06 Webhook 인증 없음

**파일**: `src/app/api/convert/audio-to-midi/route.ts` (L243-L272)

**내용**: `PATCH /api/convert/audio-to-midi` (webhook 엔드포인트)에 인증 검증이 없다. 임의의 외부 요청자가 `jobId`와 `status`를 조작하여 악의적으로 MIDI URL을 주입하거나 작업 상태를 변조할 수 있다.

```typescript
// 현재 코드 - 인증 검사 없음
export async function PATCH(request: NextRequest): Promise<NextResponse> {
  const body = await request.json() as {
    jobId: string;
    status: 'done' | 'error';
    midiUrl?: string;
    error?: string;
  };
  // 검증 없이 바로 DB 업데이트
  await supabase.from('audio_jobs').update({...}).eq('id', body.jobId);
```

**개선 방향**: Webhook 공유 시크릿 검증(HMAC 서명 또는 Bearer token)이 필요하다.

---

### ISS-002 [HIGH] 코드 대체 사전 규칙 논리 오류 (Fm → Fmaj7)

**파일**: `src/lib/chord-simplifier.ts` (L28)

**내용**: `Fm`(F 단조)의 beginner 대체 코드가 `Fmaj7`(F 장조 7th)로 설정되어 있다. 이는 음악적으로 잘못된 대체이다. 단조 코드를 장조 코드로 대체하면 곡의 분위기가 완전히 달라진다.

```typescript
Fm: { beginner: 'Fmaj7', intermediate: 'Fm', advanced: 'Fm' }, // Fm(단조) → Fmaj7(장조): 음악적 오류
```

**개선 방향**: `Fm`의 beginner 대체는 `Fm7` 또는 연주 가능한 단조 대체 코드(예: `Am`)로 변경해야 한다.

---

### ISS-003 [HIGH] `ん` 발음 매핑 오류

**파일**: `src/lib/japanese-reading.ts` (L77)

**내용**: 일본어 `ん`(n 받침)이 `'응'`으로 매핑되어 있다. 한국어 발음 표기에서 `ん`은 문맥에 따라 '은', '응', '온' 등 다르게 발음되나, 단독으로는 '으' 또는 '응'이 가능하다. 그러나 단어 중간에 위치할 때(예: `なんとか` = '난토카')는 받침 'ㄴ'으로 처리되어야 한다. 현재는 `응`으로 고정 출력되어 발음 정확도에 영향을 준다.

```typescript
わ: '와', を: '오', ん: '응',  // ん의 위치 의존적 발음이 '응'으로 고정됨
```

**개선 방향**: `ん` 처리 시 다음 음절을 확인하여 앞 음절의 받침 또는 독립 음절로 처리하는 로직이 필요하다. 예: `なんとか` → '난토카' (ん → ㄴ 받침).

---

### ISS-004 [MEDIUM] 촉음(っ) 발음 생략 처리

**파일**: `src/lib/japanese-reading.ts` (L93, L117-119)

**내용**: 촉음 `っ`가 발음 결과에서 완전히 생략된다. 촉음은 다음 자음을 겹쳐 발음하는 효과(예: `きって` = '킷테')인데, 현재 코드는 단순 생략으로 `きって` → '키테'로 변환되어 발음 안내가 부정확하다.

```typescript
っ: '', // 촉음 (다음 자음 강조 → 생략 또는 앞 음절 받침 처리)
// 실제 처리: 그냥 건너뜀 (i += 1; continue;)
```

**개선 방향**: 촉음 다음에 오는 자음의 한국어 받침(예: ㅅ, ㄱ, ㄷ 등)을 앞 음절에 붙이거나 동일 자음을 반복하는 방식으로 처리해야 한다.

---

### ISS-005 [MEDIUM] 장음 부호(ー) 발음 매핑 오류

**파일**: `src/lib/japanese-reading.ts` (L94)

**내용**: 일본어 장음 부호 `ー`(카타카나 장음)가 `'에'`로 고정 매핑되어 있다. 장음 부호는 앞 모음을 연장하는 기호이므로 `ー` 자체를 '에'로 출력하는 것은 잘못된 발음이다. 예: `コーヒー`(코피) → 현재는 '코에히에'로 잘못 변환된다.

```typescript
ー: '에', // 장음 부호 → 앞 모음 연장 (간략화) — '에'로 고정은 오류
```

**개선 방향**: 장음 부호 처리 시 이전 음절의 모음을 파악하여 해당 모음을 반복하거나, 장음을 나타내는 별도 표기(~, ː 등)를 사용해야 한다.

---

### ISS-006 [MEDIUM] 검색 캐시 쿼리 SQL 인젝션 취약점

**파일**: `src/app/api/search/route.ts` (L135)

**내용**: `searchCache()` 함수에서 Supabase `.ilike()` 쿼리에 `sanitizedQuery`를 직접 삽입하고 있다. `sanitizeSearchQuery()` 함수의 구체적인 구현에 따라 SQL 인젝션 가능성이 있다. 특히 `%` 또는 `_` 와일드카드 문자가 포함된 검색어가 의도치 않은 쿼리 동작을 유발할 수 있다.

```typescript
.or(`title.ilike.%${query}%,artist.ilike.%${query}%`)
// query에 '%'나 '_'가 포함되면 ILIKE 패턴으로 의도치 않게 동작
```

**개선 방향**: `sanitizeSearchQuery()`에서 ILIKE 와일드카드 문자(`%`, `_`, `\`)를 이스케이프 처리해야 한다.

---

### ISS-007 [MEDIUM] `saveToCache()` upsert 충돌 컬럼 (`title,artist`) 누락 가능성

**파일**: `src/app/api/search/route.ts` (L178)

**내용**: `sheets` 테이블의 upsert 시 `onConflict: 'title,artist'`를 사용하는데, DB DDL에는 이 컬럼 조합에 대한 UNIQUE 제약이 명시되어 있지 않다. UNIQUE 인덱스 없이 `onConflict`를 지정하면 PostgreSQL에서 upsert가 아닌 insert로 동작하여 중복 데이터가 생성될 수 있다.

```typescript
const { data, error } = await supabase
  .from('sheets')
  .upsert(insertData, { onConflict: 'title,artist' }) // UNIQUE 제약 DB에 없음
```

**개선 방향**: `supabase/migrations/001_initial.sql`에 `UNIQUE(title, artist)` 제약을 추가하거나, upsert 대신 select → insert 패턴으로 변경해야 한다.

---

### ISS-008 [MEDIUM] F07 비로그인 사용자 로컬스토리지 동기화 미구현

**내용**: PRD F07 수용 기준에서 "비로그인 사용자는 로컬스토리지에 임시 저장하고, 로그인 시 동기화한다"고 명시되어 있으나, 현재 `/api/favorites` API는 비로그인 시 401만 반환하고, 로컬스토리지 저장 및 로그인 후 동기화 로직이 미구현 상태이다.

---

### ISS-009 [MEDIUM] 오디오→MIDI 변환 10분 길이 제한 미구현

**파일**: `src/app/api/convert/audio-to-midi/route.ts`

**내용**: PRD F06 수용 기준에서 "최대 길이 10분"을 요구하나, `validateAudioFile()` 함수에서 파일 크기(20MB)는 검증하지만 오디오 파일 재생 시간(길이) 검증이 없다. 파일 길이는 서버에서 오디오 디코딩 없이는 확인이 어렵지만, 클라이언트에서는 `audio.duration` 으로 확인 가능하다.

---

### ISS-010 [MEDIUM] `chord-simplifier.ts` 코드 커버리지 PRD 목표 미달

**파일**: `src/lib/chord-simplifier.ts`

**내용**: `CHORD_SUBSTITUTION_MAP`에 약 70개의 코드가 구현되어 있으나, PRD에서 "주요 코드 100개 이상" 커버리지를 목표로 한다. 미구현 코드로는 9th, 11th, 13th 확장 코드, add11, add13, 일부 sus/dim 변종 등이 있다.

---

### ISS-011 [LOW] 홈 페이지 인기 악보가 하드코딩된 샘플 데이터

**파일**: `src/app/page.tsx` (L17-84)

**내용**: 홈 페이지의 인기 악보 목록이 `POPULAR_SHEETS` 배열로 하드코딩되어 있다. 코드 주석에 "실제 데이터는 API에서 가져옴"이라고 명시되어 있으나, 실제 API 연동이 구현되지 않았다. `play_count` 기반 실제 인기 악보가 아닌 고정 목록이 표시된다.

---

### ISS-012 [LOW] `japanese-reading.ts` kuroshiro 내부 API 의존

**파일**: `src/lib/japanese-reading.ts` (L159)

**내용**: kuroshiro의 공개 API 대신 내부 프라이빗 메서드 `_analyzer.parse()`를 사용하고 있다. 이는 kuroshiro 라이브러리 업데이트 시 breaking change 발생 가능성이 있다.

```typescript
const tokenized = await (kuroshiro as any)._analyzer.parse(text); // 내부 API 사용
```

---

### ISS-013 [LOW] UX 명세 URL과 빌드 결과 불일치

**내용**: UX 명세(`ux-spec.md`)에서 `/my` (내 악보) 및 `/settings` 페이지가 정의되어 있으나, 빌드 결과에서는 `/favorites` 페이지로 구현되어 있다. `/my` 경로가 없거나 리다이렉트 처리가 필요하다.

---

### ISS-014 [LOW] `convertLyrics()` 순차 처리로 인한 성능 이슈

**파일**: `src/lib/japanese-reading.ts` (L241-251)

**내용**: `convertLyrics()`가 `for...of` 루프로 각 줄을 순차적으로 처리한다. 200줄 처리 시 각 줄의 kuroshiro 처리 시간이 누적되어 3초 제한을 초과할 가능성이 있다.

```typescript
for (const line of lyrics) {   // 순차 처리 - 200줄 × 처리시간
  const converted = await convertLine(line);
```

**개선 방향**: `Promise.all(lyrics.map(convertLine))`로 병렬 처리하면 성능이 개선된다.

---

### ISS-015 [LOW] 인기 악보 샘플 데이터에 키(key) 불일치

**파일**: `src/app/page.tsx` (L21)

**내용**: `夜に駆ける`의 key가 'A'로 설정되어 있으나 실제 곡은 A 장조(또는 관련 조성)이며, UX 명세 와이어프레임(3.1절)에서는 "C장조"로 예시되어 있어 불일치가 있다. 이는 사소하지만 사용자에게 잘못된 정보를 제공할 수 있다.

---

## 4. 개선 권고사항

### P0 - 즉시 수정 필요 (출시 전)

| 우선순위 | 이슈 ID | 내용 | 예상 공수 |
|---------|---------|------|---------|
| P0-01 | ISS-001 | Webhook 엔드포인트 인증 추가 (HMAC 서명 또는 Secret 검증) | 0.5일 |
| P0-02 | ISS-002 | `Fm` 대체 코드 오류 수정 (`Fmaj7` → `Fm7` 또는 `Am`) | 0.5일 |
| P0-03 | ISS-007 | `sheets` 테이블에 `UNIQUE(title, artist)` 제약 추가 | 0.5일 |

### P1 - 출시 전 개선 권장

| 우선순위 | 이슈 ID | 내용 | 예상 공수 |
|---------|---------|------|---------|
| P1-01 | ISS-003 | `ん` 발음 처리 개선 (문맥 기반 받침 처리) | 1일 |
| P1-02 | ISS-004 | 촉음(っ) 처리 개선 (자음 겹침 표기) | 1일 |
| P1-03 | ISS-005 | 장음 부호(ー) 처리 수정 (앞 모음 연장) | 0.5일 |
| P1-04 | ISS-006 | ILIKE 쿼리 와일드카드 이스케이프 처리 | 0.5일 |
| P1-05 | ISS-008 | 비로그인 로컬스토리지 즐겨찾기 저장 및 동기화 구현 | 2일 |
| P1-06 | ISS-010 | 코드 대체 사전 100개 이상으로 확충 | 1일 |

### P2 - 출시 후 1스프린트 내 개선

| 우선순위 | 이슈 ID | 내용 | 예상 공수 |
|---------|---------|------|---------|
| P2-01 | ISS-009 | 오디오 파일 재생 시간(10분) 클라이언트 검증 추가 | 0.5일 |
| P2-02 | ISS-011 | 홈 인기 악보 API 연동 (play_count 기반 실시간 조회) | 1일 |
| P2-03 | ISS-012 | kuroshiro 공개 API로 교체 또는 내부 API 의존성 문서화 | 0.5일 |
| P2-04 | ISS-014 | `convertLyrics()` 병렬 처리로 성능 개선 | 0.5일 |

### P3 - 로드맵 개선사항

| 우선순위 | 이슈 ID | 내용 | 예상 공수 |
|---------|---------|------|---------|
| P3-01 | ISS-013 | `/my` 경로 구현 또는 `/favorites`로 리다이렉트 | 0.5일 |
| P3-02 | ISS-015 | 샘플 데이터 키 정보 정확성 검토 | 0.5일 |
| P3-03 | - | Rate Limiting 실제 동작 테스트 (IP별 분당 30회) | 1일 |
| P3-04 | - | 접근성(WCAG 2.1 AA) 감사 및 수정 | 2일 |

---

## 5. 테스트 커버리지 현황

### 5.1 현재 상태

현재 프로젝트에 **자동화 테스트가 전혀 없다**.

- 단위 테스트(Jest): 0개
- 통합 테스트: 0개
- E2E 테스트(Playwright): 0개

PRD 6.4절에 "Jest + React Testing Library: 단위/통합 테스트", "Playwright: E2E 테스트"가 개발 도구로 명시되어 있으나 미구현 상태이다.

---

### 5.2 추가 권고 테스트 목록

#### 단위 테스트 (Jest) — 우선순위 높음

| 테스트 파일 | 테스트 대상 | 핵심 케이스 |
|------------|-----------|-----------|
| `chord-simplifier.test.ts` | `simplifyChord()`, `CHORD_SUBSTITUTION_MAP` | 각 난이도별 변환 정확성, fallback 로직, 음악적 오류 검증 |
| `japanese-reading.test.ts` | `hiraganaToKorean()`, `katakanaToHiragana()`, `convertLine()` | 각 행(行)별 변환, 촉음, 장음, 혼합 문자, fallback |
| `sheet-parser.test.ts` | `normalizeChordifyResponse()`, `sanitizeSearchQuery()` | XSS 입력, 특수문자, 빈 입력 |
| `api-helpers.test.ts` | 공통 헬퍼 함수 | 에러 응답 형식, 페이지네이션 계산 |

#### API 통합 테스트 (Jest + supertest 또는 Next.js test utils) — 우선순위 높음

| 테스트 파일 | 엔드포인트 | 핵심 케이스 |
|------------|-----------|-----------|
| `search.api.test.ts` | `GET /api/search` | 캐시 히트/미스, 타임아웃, 빈 결과, 유효성 검증 |
| `convert-lyrics.api.test.ts` | `POST /api/convert/lyrics` | 정상 변환, 캐시 저장, 200줄 제한, 빈 배열 |
| `convert-chord.api.test.ts` | `POST /api/convert/chord` | 각 난이도별 변환, 잘못된 난이도, 빈 배열 |
| `audio-to-midi.api.test.ts` | `POST /api/convert/audio-to-midi` | 파일 유효성, 동시 작업 제한, webhook 처리 |
| `favorites.api.test.ts` | `POST/GET/DELETE /api/favorites` | 인증 필요, 중복 처리, 없는 악보 처리 |

#### E2E 테스트 (Playwright) — 우선순위 중간

| 테스트 시나리오 | 검증 항목 |
|--------------|---------|
| 검색 플로우 | 홈에서 검색 → 검색 결과 → 악보 상세 페이지 이동 |
| 악기 전환 플로우 | 악보 상세에서 기타→우쿨렐레 전환 → 다이어그램 즉시 갱신 확인 |
| 난이도 변경 플로우 | 고급→초급 전환 → 바레코드 대체 → 원본 복구 |
| 발음 ON/OFF 플로우 | 한국어 발음 토글 → 가사 아래 발음 표기 표시/숨김 |
| 오디오 업로드 플로우 | `/convert` 파일 드래그앤드롭 → 유효성 검사 → 변환 시작 |
| 즐겨찾기 플로우 | 로그인 → 악보 즐겨찾기 → 내 악보 목록 확인 |
| 반응형 레이아웃 | 모바일(375px), 태블릿(768px), 데스크탑(1280px) 레이아웃 확인 |

#### 성능 테스트 — 우선순위 중간

| 테스트 | 목표 |
|--------|------|
| Lighthouse CI | LCP ≤ 2.5초, 성능 점수 ≥ 80 |
| 검색 응답 시간 측정 | 캐시 히트 ≤ 500ms, 캐시 미스 ≤ 5000ms |
| 가사 변환 속도 | 200줄 ≤ 3000ms |
| 코드 다이어그램 렌더링 | 전체 악보 ≤ 1000ms |

#### 접근성 테스트 — 우선순위 낮음

| 테스트 | 도구 | 기준 |
|--------|------|------|
| 자동 접근성 감사 | axe-core + Playwright | WCAG 2.1 AA 위반 0건 |
| 키보드 내비게이션 | 수동 테스트 | Tab 순서, Enter/Space 동작 |
| 스크린 리더 | NVDA/VoiceOver | ARIA 레이블 읽힘 확인 |
| 색상 대비 | Colour Contrast Analyser | 텍스트 4.5:1 이상 |

---

### 5.3 테스트 환경 설정 권고

```json
// package.json 추가 권고 devDependencies
{
  "jest": "^29",
  "@testing-library/react": "^14",
  "@testing-library/user-event": "^14",
  "jest-environment-jsdom": "^29",
  "@playwright/test": "^1.40",
  "axe-playwright": "^1.2"
}
```

```typescript
// jest.config.ts 권고 설정
export default {
  preset: 'ts-jest',
  testEnvironment: 'node',       // API 테스트용
  // 또는 'jsdom'               // 컴포넌트 테스트용
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/lib/**/*.ts',
    'src/app/api/**/*.ts',
    '!src/**/*.d.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 80,
      lines: 80,
    },
  },
};
```

---

> 문서 버전: 1.0
> 최종 업데이트: 2026-02-22
> 작성: qa-engineer
> 다음 검토 시점: 이슈 수정 후 재검증
