# 보안 검토 보고서 (Security Review Report)
> 작성: security-engineer | 날짜: 2026-02-22 | 버전: 1.0
> 대상: Guitar Code Web App (Next.js 14 + Supabase)

---

## 목차

1. [OWASP Top 10 검토](#1-owasp-top-10-검토)
2. [발견된 취약점 (심각도별)](#2-발견된-취약점-심각도별)
3. [Supabase RLS 정책 검토](#3-supabase-rls-정책-검토)
4. [API 보안 현황](#4-api-보안-현황)
5. [보안 헤더 검토](#5-보안-헤더-검토)
6. [즉시 수정 필요 항목](#6-즉시-수정-필요-항목)

---

## 1. OWASP Top 10 검토

### A01: Broken Access Control (접근 제어 취약점)

**상태: MEDIUM 위험**

| 엔드포인트 | 인증 적용 | 평가 |
|---|---|---|
| `GET /api/search` | 미적용 (공개) | 정상 (공개 기능) |
| `GET /api/sheets/[id]` | 미적용 (공개) | 정상 (공개 캐시) |
| `POST /api/favorites` | 적용 (JWT) | 정상 |
| `GET /api/favorites` | 적용 (JWT) | 정상 |
| `DELETE /api/favorites/[sheetId]` | 적용 (JWT) | 정상 |
| `POST /api/convert/audio-to-midi` | 미적용 (익명 허용) | **주의** |
| `GET /api/convert/audio-to-midi/[jobId]` | 미적용 | **취약** |
| `PATCH /api/convert/audio-to-midi` (webhook) | 인증 없음 | **Critical** |
| `GET /api/midi/[id]` | 미적용 | 주의 |

**주요 문제:**
- `PATCH /api/convert/audio-to-midi` (Webhook 엔드포인트)는 인증 없이 누구나 호출 가능하여 임의로 작업 상태를 `done`/`error`로 조작 가능 (`route.ts:243-272`)
- `GET /api/convert/audio-to-midi/[jobId]`는 인증 없이 모든 jobId의 상태를 조회할 수 있어 타인의 변환 작업 정보(midi_url 포함) 노출 위험
- `audio_jobs` RLS 정책이 `user_id IS NULL` 허용으로 익명 작업은 누구든 조회 가능 (`001_initial.sql:285`)

---

### A02: Cryptographic Failures (암호화 실패)

**상태: LOW 위험**

- Supabase Auth JWT를 통한 세션 관리는 안전하게 구현됨
- HTTPS 강제화: `Strict-Transport-Security` 헤더 적용 (`next.config.ts:55-58`)
- `SUPABASE_SERVICE_ROLE_KEY`는 서버 사이드 전용으로 클라이언트 미노출 확인 (`server.ts:47-65`)
- Storage 비공개 버킷(`audio-uploads`, `converted-midi`)은 서명 URL 방식 사용 — 적절
- `midi-files` 버킷은 공개(public read) — 악보 MIDI는 공개 데이터이므로 허용 범위 내

**우려 사항:**
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`는 공개 환경 변수로 클라이언트에 노출됨. Supabase 설계 상 의도된 것이나, RLS 정책 강화가 반드시 병행되어야 함

---

### A03: Injection (인젝션)

**상태: LOW~MEDIUM 위험**

**SQL Injection:**
- Supabase JS 클라이언트는 파라미터화된 쿼리를 내부적으로 사용하므로 직접적인 SQL Injection 위험 없음
- `search/route.ts:135`의 `.or()` 조건은 Supabase 클라이언트를 통해 안전하게 처리됨

**XSS (Cross-Site Scripting):**
- `sanitizeSearchQuery()` 함수 (`sheet-parser.ts:331-337`)가 `<>&'"` 특수문자를 제거함 — 기본 처리 존재
- 그러나 제거 방식(삭제)은 인코딩(escape)과 다름. 일본어/한국어 검색어 처리 시 유니코드 특수문자는 미처리될 수 있음
- JSON 응답이 React DOM에 의해 렌더링되므로 서버 응답의 XSS 위험은 낮음

**JSONB Injection:**
- `sheet_data` JSONB 컬럼에는 Chordify 외부 API 응답이 직접 저장됨 (`search/route.ts:162-178`). 외부 API 응답의 신뢰도에 따라 JSONB 내 악의적 데이터 저장 가능

---

### A04: Insecure Design (안전하지 않은 설계)

**상태: MEDIUM 위험**

- **Webhook 인증 부재**: `PATCH /api/convert/audio-to-midi` 엔드포인트는 Supabase Edge Function의 콜백을 받는 용도이나, 호출자 검증 로직이 전혀 없음 (`route.ts:243-272`). 공격자가 임의의 `jobId`로 상태 조작 가능
- **익명 파일 업로드 허용**: `anonymous/{timestamp}_{filename}` 경로로 인증 없이 파일 업로드 허용 (`route.ts:101`). 악의적 사용자가 스토리지를 남용할 수 있음
- **Rate Limiting 미구현**: `proxy.ts`의 rate limiting은 `x-ratelimit-remaining` 헤더 값이 `'0'`인 경우만 차단 (`proxy.ts:26-32`). 이는 실제 차단이 아닌 헤더 확인에 불과하며, 해당 헤더는 외부에서 조작 가능

---

### A05: Security Misconfiguration (보안 설정 오류)

**상태: HIGH 위험**

- **`ignoreBuildErrors: true`**: `next.config.ts:9`에서 TypeScript 빌드 오류를 무시 설정. 타입 오류로 인한 런타임 취약점이 배포 시 감지되지 않을 수 있음
- **`require()` 동적 임포트**: `server.ts:48`에서 `createClient`를 `require()`로 동적 임포트. 이는 TypeScript 타입 검사를 우회하며 번들 최적화 방해
- **Content-Security-Policy 미설정**: `next.config.ts` 보안 헤더에 CSP 헤더 없음. XSS 방어의 핵심 메커니즘 부재
- **CORS 정책 미명시**: API 라우트에 CORS 헤더 미설정. Next.js 기본 동작에 의존
- **Storage 버킷 설정이 주석 처리**: `001_initial.sql:298-312`에서 버킷 생성 SQL이 전부 주석 처리. 자동화된 배포 시 버킷 설정 누락 위험

---

### A06: Vulnerable Components (취약한 구성요소)

**상태: UNKNOWN (검토 필요)**

- `package.json` 파일을 통한 의존성 버전 직접 검토 미수행
- 주요 의존성: `@supabase/ssr`, `@supabase/supabase-js`, `next`, `zod`, `kuroshiro`, `kuromoji`
- `basic-pitch` (WASM/Python) 외부 서비스 의존 시 해당 서비스의 보안 상태 확인 필요
- **권장**: `npm audit`를 통한 알려진 취약점 스캔 필요

---

### A07: Identification and Authentication Failures (인증 실패)

**상태: MEDIUM 위험**

- Supabase Auth JWT 기반 인증은 업계 표준으로 기본 구현은 안전
- `createSupabaseServerClient()`에서 쿠키 기반 세션 관리 적절히 구현 (`server.ts:13-41`)
- `updateSession()`에서 `getUser()` 강제 호출로 세션 갱신 보장 (`middleware.ts:37`)
- **문제**: 미들웨어 파일명이 `proxy.ts`로 되어 있어 Next.js가 미들웨어로 인식하지 못할 가능성. 실제 미들웨어 파일은 `middleware.ts`여야 함
- **문제**: `isProtectedApiRoute()`가 `middleware.ts`에 정의되어 있으나, `proxy.ts`에서 이 함수를 사용하지 않음 (`proxy.ts` 전체 참조). 보호된 API 경로 목록이 실제로 미들웨어 차원에서 강제되지 않고 있음

---

### A08: Software and Data Integrity Failures (무결성 실패)

**상태: MEDIUM 위험**

- Webhook 서명 검증 없음: `PATCH /api/convert/audio-to-midi`는 외부 서비스 콜백을 받지만 요청의 진위 여부를 서명/토큰으로 검증하지 않음
- `audio_jobs` 테이블에서 `midi_url` 값이 webhook 콜백에 의해 임의로 설정될 수 있음 (`route.ts:259-264`)
- JSONB `sheet_data` 내용의 스키마 검증 없이 외부 API 응답을 직접 저장

---

### A09: Security Logging and Monitoring Failures (로깅 실패)

**상태: MEDIUM 위험**

- 기본적인 `console.error()` / `console.warn()` 로깅만 존재
- 구조화된 로깅(structured logging) 미구현
- 보안 관련 이벤트(인증 실패, 인가 실패, 이상 접근 패턴) 에 대한 별도 로깅 없음
- Sentry DSN이 환경변수로 정의되어 있으나 (`api-spec.md:626`), 코드에서 Sentry 초기화 또는 사용 확인 불가
- 감사 로그(audit log) 테이블 또는 구조 없음
- 인증 실패, 권한 거부 이벤트에 대한 알림 체계 없음

---

### A10: Server-Side Request Forgery (SSRF)

**상태: MEDIUM 위험**

- `search/route.ts:48-58`: `CHORDIFY_API_BASE_URL` 환경변수를 `new URL()` base로 사용하여 외부 API 호출. 환경변수가 악의적으로 설정되면 내부 네트워크 탐색 가능 (서버 환경 설정 문제)
- `midi/[id]/route.ts:102-104`: DB에서 가져온 `midiUrl` 값이 `http://` 또는 `https://`로 시작하면 즉시 리다이렉트 처리. DB에 저장된 `midi_url` 값이 조작되면 임의 URL로 사용자 리다이렉트 가능 (Open Redirect)
- Supabase Storage URL 검증 없이 리다이렉트 수행

---

## 2. 발견된 취약점 (심각도별)

### Critical (즉시 수정)

#### VULN-001: Webhook 엔드포인트 무인증 접근

- **위치**: `src/app/api/convert/audio-to-midi/route.ts:243-272`
- **설명**: `PATCH /api/convert/audio-to-midi` 엔드포인트가 인증 없이 공개 접근 가능. 누구든지 `{ "jobId": "<uuid>", "status": "done", "midiUrl": "..." }` payload로 임의 작업의 상태를 조작 가능
- **영향**: 데이터 무결성 침해, 타인의 변환 작업 결과 조작
- **수정 방법**:
  ```typescript
  // 방법 1: Shared Secret 검증
  const webhookSecret = process.env.WEBHOOK_SECRET;
  const receivedSecret = request.headers.get('x-webhook-secret');
  if (!webhookSecret || receivedSecret !== webhookSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 방법 2: Supabase Edge Function에서 서비스 롤 키 토큰 검증
  // Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY> 헤더 확인
  ```

#### VULN-002: 실질적 Rate Limiting 미구현

- **위치**: `src/proxy.ts:26-32`
- **설명**: 현재 rate limiting은 `x-ratelimit-remaining` 헤더 값이 `'0'`인 경우만 차단하는 구조. 이 헤더는 클라이언트가 임의로 설정하거나 생략할 수 있으며, 실제 요청 횟수를 추적하지 않음. 파일 업로드(`/api/convert/audio-to-midi`)는 20MB 파일을 제한 없이 반복 전송 가능
- **영향**: DoS 공격, 스토리지 남용, API 비용 급증
- **수정 방법**: Upstash Redis + `@upstash/ratelimit` 라이브러리 사용, 또는 Vercel Firewall 규칙 설정

---

### High (배포 전 수정)

#### VULN-003: audio-to-midi 작업 상태 조회 무인증

- **위치**: `src/app/api/convert/audio-to-midi/[jobId]/route.ts:13-61`
- **설명**: 작업 상태 조회 엔드포인트에 인증이 없어 누구나 유효한 UUID를 추측하거나 열거하여 타인의 변환 작업 정보(midi_url 포함)를 조회 가능
- **영향**: 사용자 개인 오디오 변환 결과 URL 노출
- **수정 방법**: 인증된 사용자만 조회 허용, 조회 시 `user_id` 일치 확인

#### VULN-004: Content-Security-Policy 헤더 미설정

- **위치**: `next.config.ts:40-63`
- **설명**: CSP 헤더 미적용. XSS 공격이 성공할 경우 브라우저 수준에서의 방어 메커니즘 없음
- **영향**: XSS 성공 시 쿠키 탈취, 세션 하이재킹
- **수정 방법**:
  ```typescript
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-eval'; connect-src 'self' https://*.supabase.co; img-src 'self' data: https:; style-src 'self' 'unsafe-inline';"
  }
  ```

#### VULN-005: TypeScript 빌드 오류 무시 설정

- **위치**: `next.config.ts:9`
- **설명**: `ignoreBuildErrors: true` 설정으로 타입 오류가 있는 코드가 프로덕션에 배포됨. 타입 오류는 런타임 오류, null dereference, 잘못된 타입 처리 등 보안 취약점으로 이어질 수 있음
- **영향**: 예기치 않은 런타임 오류, 타입 불일치로 인한 보안 검증 우회
- **수정 방법**: 빌드 환경 문제(V: 드라이브) 해결 후 `ignoreBuildErrors: false`로 변경

#### VULN-006: Open Redirect 취약점

- **위치**: `src/app/api/midi/[id]/route.ts:102-104`
- **설명**: DB에 저장된 `midi_url` 값이 `http://`나 `https://`로 시작하면 URL 검증 없이 즉시 302 리다이렉트. DB `midi_url` 컬럼이 조작되거나 Chordify API가 악의적 URL을 반환하면 사용자를 임의 사이트로 리다이렉트 가능
- **영향**: 피싱 공격, 사용자 신뢰 악용
- **수정 방법**:
  ```typescript
  // 허용된 도메인 화이트리스트 검증
  const ALLOWED_MIDI_DOMAINS = ['supabase.co', 'chordify.net'];
  const url = new URL(midiUrl);
  if (!ALLOWED_MIDI_DOMAINS.some(d => url.hostname.endsWith(d))) {
    return NextResponse.json({ error: 'Invalid MIDI URL' }, { status: 400 });
  }
  ```

---

### Medium (배포 후 수정)

#### VULN-007: 익명 사용자 무제한 파일 업로드

- **위치**: `src/app/api/convert/audio-to-midi/route.ts:99-101`
- **설명**: 인증 없는 익명 사용자도 20MB 오디오 파일 업로드 가능. `anonymous/{timestamp}_{filename}` 경로로 저장되며, 동시 작업 체크도 익명 사용자에게는 작동 안 함 (`route.ts:209`)
- **영향**: 스토리지 비용 남용, DoS 가능성
- **수정 방법**: 익명 업로드를 차단하거나, 익명 업로드 시 별도의 더 강한 rate limit 적용

#### VULN-008: MIME 타입 검증 우회 가능

- **위치**: `src/app/api/convert/audio-to-midi/route.ts:38`
- **설명**: `file.type !== ''` 조건으로 빈 MIME 타입인 경우 타입 검사를 건너뜀. 확장자 기반 검증(`ALLOWED_EXTENSIONS`)만으로는 파일 내용 검증이 불가. 공격자가 악성 파일을 `.mp3` 확장자로 업로드 가능
- **영향**: 악성 파일 업로드 (실행 가능 파일, 악성 스크립트 위장)
- **수정 방법**: file magic bytes (file header) 검증 추가, 또는 서버 사이드에서 실제 오디오 파일 파싱 시도

#### VULN-009: `require()` 동적 임포트 사용

- **위치**: `src/lib/supabase/server.ts:48`
- **설명**: `createSupabaseAdminClient()`에서 `const { createClient } = require('@supabase/supabase-js')` 사용. TypeScript 타입 검사 우회, 번들러 최적화 방해, 런타임 의존성 오류 위험
- **영향**: 타입 안전성 저하, 잠재적 런타임 오류
- **수정 방법**: `import { createClient } from '@supabase/supabase-js'` 정적 임포트로 변경

#### VULN-010: 구조화된 로깅 및 보안 모니터링 미구현

- **위치**: 전체 `src/app/api/**/*.ts`
- **설명**: 모든 API 라우트에서 `console.error()` / `console.warn()`만 사용. 인증 실패, 인가 거부, 이상 접근에 대한 구조화된 로그 및 알림 없음
- **영향**: 공격 탐지 불가, 인시던트 대응 어려움
- **수정 방법**: Sentry 연동 구현, 구조화된 로그 포맷 도입, 보안 이벤트 별도 로깅

#### VULN-011: `sanitizeSearchQuery` HTML 특수문자 제거 방식

- **위치**: `src/lib/sheet-parser.ts:331-337`
- **설명**: `<>&'"` 특수문자를 제거(삭제)하는 방식 사용. 유니코드 제어문자, 특수 공백 문자 등은 처리되지 않음. 또한 제거가 아닌 인코딩(encoding)이 더 안전한 표준 방식
- **영향**: 제한적이나 우회 가능성 존재
- **수정 방법**: DOMPurify 서버 사이드 버전 또는 `validator.js` 라이브러리 활용

---

### Low (모니터링 / 중기 개선)

#### VULN-012: `proxy.ts` 파일명 이슈 (미들웨어 비활성화 위험)

- **위치**: `src/proxy.ts`
- **설명**: Next.js 미들웨어는 반드시 `src/middleware.ts` (또는 `middleware.ts`)여야 인식됨. `proxy.ts`는 Next.js가 미들웨어로 자동 실행하지 않음. 보안 헤더와 세션 갱신 로직이 실제로 적용되지 않을 수 있음
- **영향**: 보안 헤더 미적용, 세션 갱신 미실행
- **수정 방법**: 파일을 `src/middleware.ts`로 이름 변경하거나, 실제 `src/middleware.ts`에서 `proxy` 함수를 `export default`로 내보내는지 확인 필요

#### VULN-013: `X-Client-IP` 헤더 노출

- **위치**: `src/proxy.ts:40`
- **설명**: `response.headers.set('X-Client-IP', ip)` — 클라이언트 IP를 응답 헤더에 포함. 이 정보는 불필요하게 클라이언트에 노출됨
- **영향**: 정보 노출 (낮은 영향도)
- **수정 방법**: 해당 헤더 제거

#### VULN-014: HSTS preload 미적용

- **위치**: `next.config.ts:55-58`
- **설명**: `Strict-Transport-Security: max-age=31536000; includeSubDomains` 설정은 존재하나 `preload` 지시어 없음
- **영향**: 첫 번째 방문 시 HTTPS 강제화 미적용 (TOFU 취약점)
- **수정 방법**: `value: 'max-age=63072000; includeSubDomains; preload'`로 변경 후 HSTS Preload List 등록

#### VULN-015: `Permissions-Policy` 헤더 미설정

- **위치**: `next.config.ts:40-63`
- **설명**: 마이크, 카메라 등 브라우저 기능 접근 제한 헤더 없음. 오디오 파일 업로드 기능 특성 상 마이크 정책이 특히 중요
- **수정 방법**:
  ```
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  ```

---

## 3. Supabase RLS 정책 검토

### 3.1 정책 현황

| 테이블 | RLS 활성화 | 읽기 정책 | 쓰기 정책 | 평가 |
|---|---|---|---|---|
| `sheets` | 활성화 | 전체 공개 | 정책 없음 (service role만) | 정상 |
| `lyrics_cache` | 활성화 | 전체 공개 | 정책 없음 (service role만) | 정상 |
| `profiles` | 활성화 | 전체 공개 | 본인만 | 주의 |
| `favorites` | 활성화 | 본인만 | 본인만 | 양호 |
| `audio_jobs` | 활성화 | 본인 + 익명 | 본인 + 익명 | 주의 |

### 3.2 상세 분석

**sheets 테이블 — 양호**
```sql
CREATE POLICY "sheets_public_read" ON sheets FOR SELECT USING (true);
```
- INSERT/UPDATE/DELETE 정책 없음 → service role만 가능 (의도된 설계, 올바름)
- 단, `anon` 키로 직접 클라이언트 접근 시도 시 쓰기 거부 확인 필요

**profiles 테이블 — 주의**
```sql
CREATE POLICY "profiles_public_read" ON profiles FOR SELECT USING (true);
```
- `display_name`, `avatar_url`, `preferred_instrument`, `preferred_difficulty` 모두 공개
- 민감한 사용자 선호도 정보의 공개 여부에 대한 비즈니스 결정 필요
- 권장: 인증된 사용자만 타인의 프로필 읽기 가능하도록 제한 검토

**audio_jobs 테이블 — 취약**
```sql
CREATE POLICY "audio_jobs_select_own"
  ON audio_jobs FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);
```
- `user_id IS NULL` 조건으로 익명 작업(모든 익명 작업)이 누구에게나 조회 가능
- 익명 사용자가 생성한 변환 작업의 `midi_url`이 타인에게 노출될 수 있음
- INSERT 정책: `auth.uid() = user_id OR user_id IS NULL` — 익명 사용자가 `user_id = NULL`로 무제한 작업 생성 가능

**favorites 테이블 — 양호**
- `auth.uid() = user_id` 조건으로 본인 데이터만 CRUD 가능
- API 레이어에서 service role을 사용하므로 RLS 정책과 병행 검증 필요 (service role은 RLS 우회)
- **주의**: `POST /api/favorites`에서 `adminSupabase`(service role) 사용 — RLS가 실질적으로 작동하지 않음. API 레이어의 `user.id` 검증에 전적으로 의존

### 3.3 개선 필요 사항

1. `audio_jobs` SELECT 정책에서 `OR user_id IS NULL` 조건 제거 또는 별도 익명 토큰 기반 접근 설계
2. `profiles` 테이블 공개 읽기 범위 재검토
3. `favorites` INSERT RLS에 `WITH CHECK` 절 강화 (현재 service role 우회로 실효성 낮음)
4. `audio_jobs` INSERT 정책에서 익명 삽입 횟수 제한 방안 검토

---

## 4. API 보안 현황

### 4.1 인증/인가 적용 현황

| 엔드포인트 | 인증 | 인가 | Zod 검증 |
|---|---|---|---|
| `GET /api/search` | 없음 (공개) | N/A | 적용 (`SearchQuerySchema`) |
| `GET /api/sheets/[id]` | 없음 (공개) | N/A | 적용 (`UUIDSchema`) |
| `POST /api/convert/lyrics` | 없음 (공개) | N/A | 적용 (`LyricsConvertSchema`) |
| `POST /api/convert/chord` | 없음 (공개) | N/A | 미확인 |
| `POST /api/convert/audio-to-midi` | 선택적 (익명 허용) | 없음 | 적용 (파일 검증) |
| `GET /api/convert/audio-to-midi/[jobId]` | **없음** | **없음** | 적용 (`UUIDSchema`) |
| `PATCH /api/convert/audio-to-midi` (webhook) | **없음** | **없음** | 부분 (payload 타입만) |
| `GET /api/midi/[id]` | 없음 | N/A | 적용 (`UUIDSchema`) |
| `POST /api/favorites` | JWT 필수 | user.id 검증 | 적용 |
| `GET /api/favorites` | JWT 필수 | user.id 검증 | 적용 |
| `DELETE /api/favorites/[sheetId]` | JWT 필수 | user.id 검증 | 적용 |

### 4.2 Rate Limiting 현황

- **설계**: IP당 분당 30회 (api-spec.md)
- **실제 구현**: `proxy.ts`의 헤더 확인 방식은 실질적 rate limiting이 아님
- **실제 적용**: Vercel Firewall 설정 여부 불명확
- **파일 업로드**: 별도 rate limit 없음 (가장 위험한 엔드포인트)
- **평가**: Rate limiting이 사실상 미구현 상태

**권장 구현 (Upstash Redis)**:
```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(30, "1 m"),
});
```

### 4.3 Zod 입력 검증 적용 현황

**잘 구현된 부분:**
- `SearchQuerySchema`: `q` 최대 200자, `instrument` enum, pagination 범위 제한
- `AddFavoriteSchema`: `sheetId` UUID 검증
- `LyricsConvertSchema`: 배열 최대 200줄, 각 줄 최대 500자
- `AudioJobQuerySchema`: `songId` UUID 검증
- 모든 UUID path parameter에 `z.string().uuid()` 검증 적용

**개선 필요 부분:**
- `PATCH /api/convert/audio-to-midi` webhook payload: 스키마 검증 없이 직접 타입 캐스팅 사용 (`route.ts:246`)
- 파일 MIME 타입: 빈 문자열 예외 처리가 검증 우회로 이어짐 (`route.ts:38`)
- 외부 Chordify API 응답: Zod 스키마로 검증 없이 직접 사용 (`route.ts:66-67`)

---

## 5. 보안 헤더 검토

### 5.1 현재 설정 (`next.config.ts`)

```
/api/:path* 경로:
  X-Content-Type-Options: nosniff        ✓ 적용
  X-Frame-Options: DENY                  ✓ 적용
  X-XSS-Protection: 1; mode=block       ✓ 적용 (레거시)
  Referrer-Policy: strict-origin-when-cross-origin  ✓ 적용

/(.*) 경로 (전체):
  Strict-Transport-Security: max-age=31536000; includeSubDomains  ✓ 적용
  X-Content-Type-Options: nosniff        ✓ 적용
  X-Frame-Options: DENY                  ✓ 적용
```

### 5.2 누락된 헤더

| 헤더 | 중요도 | 설명 | 권장 값 |
|---|---|---|---|
| `Content-Security-Policy` | **Critical** | XSS 방어의 핵심 | `default-src 'self'; script-src 'self'` 등 |
| `Permissions-Policy` | Medium | 브라우저 기능 제한 | `camera=(), microphone=(), geolocation=()` |
| `X-DNS-Prefetch-Control` | Low | DNS 프리페치 제어 | `off` |
| HSTS `preload` | Low | HSTS 사전 등록 | `max-age=63072000; includeSubDomains; preload` |

### 5.3 중복/불필요 헤더

- `X-XSS-Protection: 1; mode=block`: 현대 브라우저(Chrome 78+)에서 제거됨. 유지해도 무해하나 불필요
- `/api/:path*`와 `/(.*)`에 `X-Content-Type-Options`, `X-Frame-Options` 중복 설정 — 동작에 문제없으나 불필요한 중복

### 5.4 proxy.ts의 보안 헤더

- `proxy.ts:36-39`에서 보안 헤더를 추가로 설정하나, `proxy.ts`가 실제 Next.js 미들웨어(`middleware.ts`)로 작동 중인지 확인 필요
- `X-Client-IP` 헤더는 보안상 불필요한 정보 노출

### 5.5 종합 평가

- 기본적인 보안 헤더는 적용되어 있음
- CSP 미설정이 가장 큰 결함
- SecurityHeaders.com 점수 기준 약 **C등급** 예상 (CSP, Permissions-Policy 누락으로 감점)

---

## 6. 즉시 수정 필요 항목

### P0 — 즉시 수정 (프로덕션 배포 전 차단)

| ID | 항목 | 파일 | 영향 |
|---|---|---|---|
| VULN-001 | Webhook 엔드포인트 무인증 접근 | `src/app/api/convert/audio-to-midi/route.ts:243` | 데이터 조작, 무결성 침해 |
| VULN-002 | 실질적 Rate Limiting 미구현 | `src/proxy.ts:26-32` | DoS, 스토리지 남용, API 비용 |

**VULN-001 수정 우선 조치:**
```typescript
// route.ts PATCH 핸들러 시작 부분에 추가
const webhookSecret = process.env.WEBHOOK_SECRET;
const authHeader = request.headers.get('authorization');
if (!webhookSecret || authHeader !== `Bearer ${webhookSecret}`) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}
```

**VULN-002 수정 우선 조치:**
- Vercel Dashboard > Firewall에서 IP별 Rate Limit 규칙 즉시 설정
- 또는 `@upstash/ratelimit` + Upstash Redis 연동

---

### P1 — 배포 전 수정 (스테이징 완료 후 배포)

| ID | 항목 | 파일 | 영향 |
|---|---|---|---|
| VULN-003 | audio-to-midi 작업 상태 조회 무인증 | `src/app/api/convert/audio-to-midi/[jobId]/route.ts` | 개인 데이터 노출 |
| VULN-004 | CSP 헤더 미설정 | `next.config.ts` | XSS 방어 부재 |
| VULN-005 | TypeScript 빌드 오류 무시 | `next.config.ts:9` | 타입 오류 배포 위험 |
| VULN-006 | Open Redirect (midi URL) | `src/app/api/midi/[id]/route.ts:102-104` | 피싱 공격 |
| VULN-012 | `proxy.ts` 파일명 이슈 | `src/proxy.ts` | 보안 헤더/미들웨어 비활성화 |

---

### P2 — 배포 후 개선 (운영 중 지속 개선)

| ID | 항목 | 파일 | 영향 |
|---|---|---|---|
| VULN-007 | 익명 사용자 무제한 파일 업로드 | `src/app/api/convert/audio-to-midi/route.ts` | 스토리지 비용 남용 |
| VULN-008 | MIME 타입 검증 우회 가능 | `src/app/api/convert/audio-to-midi/route.ts:38` | 악성 파일 업로드 |
| VULN-009 | `require()` 동적 임포트 | `src/lib/supabase/server.ts:48` | 타입 안전성 저하 |
| VULN-010 | 구조화된 로깅 미구현 | 전체 API 라우트 | 공격 탐지 불가 |
| VULN-011 | sanitize 방식 개선 | `src/lib/sheet-parser.ts:331` | 제한적 우회 가능성 |
| VULN-013 | `X-Client-IP` 헤더 노출 | `src/proxy.ts:40` | 정보 노출 |
| VULN-014 | HSTS preload 미적용 | `next.config.ts:57` | 첫 방문 HTTPS 미강제 |
| VULN-015 | Permissions-Policy 미설정 | `next.config.ts` | 브라우저 기능 제한 없음 |

---

## 요약

### 전체 보안 점수: 62/100 (C 등급)

| 영역 | 점수 | 평가 |
|---|---|---|
| 인증/인가 | 65/100 | 일부 엔드포인트 미적용 |
| 입력 검증 | 75/100 | Zod 적극 활용, 일부 누락 |
| 보안 헤더 | 60/100 | 기본 헤더 있으나 CSP 없음 |
| RLS 정책 | 70/100 | 대체로 적절, audio_jobs 취약 |
| Rate Limiting | 20/100 | 사실상 미구현 |
| 로깅/모니터링 | 30/100 | 기본 console 로그만 |
| 암호화 | 85/100 | 표준 준수 |

### 핵심 개선 요약

1. **즉시**: Webhook 인증 추가 + 실질적 Rate Limiting 구현
2. **단기**: CSP 헤더 설정, 작업 조회 인증 추가, Open Redirect 수정
3. **중기**: 구조화된 로깅, Sentry 연동, RLS 정책 강화
4. **장기**: 보안 자동화 (npm audit CI 통합, DAST 스캔)

---

> 문서 버전: 1.0 | 최종 업데이트: 2026-02-22
> 검토 범위: `src/app/api/**`, `src/lib/supabase/**`, `src/proxy.ts`, `next.config.ts`, `supabase/migrations/001_initial.sql`
