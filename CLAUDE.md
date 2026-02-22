# Guitar Code — CLAUDE.md

## 프로젝트 개요

기타/우쿨렐레 코드 악보 검색·표시 웹앱.
곡 제목 검색 시 실제 코드 진행을 가져와 악보로 표시하고 MIDI로 재생한다.

- **기술 스택**: Next.js 16.1.6 (webpack), Supabase, TypeScript
- **배포**: Vercel
- **작업 디렉토리**: `V:\00.Projects_jrn\Guitar code`
- **개발 서버**: `npm run dev` → `node ./run-build.js dev --webpack` → port 3001 (3000이 자주 점유됨)

---

## 핵심 아키텍처

### 검색 우선순위 (`src/app/api/search/route.ts`)

```
1. Supabase 캐시 (guitar_sheets 테이블)
2. Chordify API          ← CHORDIFY_API_KEY 설정 시
3. 로컬 song-db         ← 18개 curated 곡 (song-db.ts)
4. Chordu.com 스크래핑   ← 실제 YouTube 기반 코드 (chordu-scraper.ts)
5. AI 코드 생성         ← OPENAI_API_KEY 또는 ANTHROPIC_API_KEY 설정 시
6. 해시 기반 fallback   ← 쿼리 해시로 일관된 랜덤 코드 생성
```

### Supabase 구성

- **프로젝트**: `fgywbfeeangvtuhazdmc` (english-game 앱과 공유)
- **테이블 접두어**: 모든 테이블/함수/트리거에 `guitar_` 접두어 필수
  - `guitar_sheets`, `guitar_lyrics_cache`, `guitar_profiles`, `guitar_favorites`, `guitar_audio_jobs`
- **서버 클라이언트**: `src/lib/supabase/server.ts` → `createSupabaseAdminClient()`

---

## 주요 파일

### API 엔드포인트
| 경로 | 역할 |
|------|------|
| `src/app/api/search/route.ts` | 곡 검색 (6단계 폴백) |
| `src/app/api/sheets/[id]/route.ts` | 악보 상세 조회 |
| `src/app/api/favorites/route.ts` | 즐겨찾기 목록 |
| `src/app/api/favorites/[sheetId]/route.ts` | 즐겨찾기 추가/삭제 |
| `src/app/api/convert/chord/route.ts` | 코드 변환 (기타↔우쿨렐레, 난이도) |
| `src/app/api/convert/lyrics/route.ts` | 일본어 가사 발음 변환 |
| `src/app/api/convert/audio-to-midi/route.ts` | 오디오→MIDI 변환 |
| `src/app/api/midi/[id]/route.ts` | MIDI 파일 서빙 |

### 핵심 라이브러리
| 파일 | 역할 |
|------|------|
| `src/lib/sheet-parser.ts` | ChordifyAPIResponse → SheetData 변환 |
| `src/lib/song-db.ts` | 18곡 curated 악보 DB + 해시 fallback |
| `src/lib/chordu-scraper.ts` | Chordu.com 스크래핑 (실제 코드 데이터) |
| `src/lib/ai-chord-generator.ts` | GPT-4o / Claude Haiku 코드 생성 |
| `src/lib/chord-db.ts` | 코드 다이어그램 데이터 (손가락 위치) |
| `src/lib/chord-simplifier.ts` | 어려운 코드 → 쉬운 코드 변환 |
| `src/lib/japanese-reading.ts` | kuroshiro 기반 일본어→한국어 발음 |
| `src/lib/ug-api.ts` | Ultimate Guitar (Cloudflare 차단 — 현재 비기능) |

### 컴포넌트
| 디렉토리 | 내용 |
|----------|------|
| `src/components/sheet/` | SheetViewer, ChordLine, LyricsDisplay |
| `src/components/player/` | MidiPlayer, PlaybackHighlight |
| `src/components/chord/` | ChordDiagram, ChordGrid |
| `src/components/search/` | SearchBar, SearchResults, SheetCard |
| `src/components/controls/` | InstrumentToggle, DifficultySelector, PronunciationToggle |
| `src/components/convert/` | AudioUploader, ConversionProgress |

---

## 코드 소스별 특성

### Chordu.com 스크래핑 (`chordu-scraper.ts`)
- `chordu.com/search?q=...` → `__NEXT_DATA__._pageData.tracks` 에서 검색 결과
- `chordu.com/{link}` → `__NEXT_DATA__._initialStoreState.chordObject` 에서 코드 데이터
- `chordObject`: `{ "beatIndex": "chordName" }` 형태, secPerBeat = 60/BPM으로 시간 변환
- **영어 인기곡**: 매우 정확 (Shape of You: C#m-F#m-B-A ✓, Hotel California: Bm-F#-G-D ✓)
- **한국/일본 곡**: 찾긴 하나 YouTube 커버 버전일 수 있어 조옮김 위험
- Node.js `https` 모듈 사용 (fetch/undici 사용 안 함), Cloudflare 없이 접근 가능

### AI 코드 생성 (`ai-chord-generator.ts`)
- Node.js `https` 모듈 사용 (undici/fetch는 OpenAI에서 타임아웃 발생)
- **OPENAI_API_KEY** → GPT-4o (정확도 높음)
- **ANTHROPIC_API_KEY** → Claude Haiku (fallback)
- 프롬프트: 쿼리에서 제목+아티스트 자동 추출, JSON 모드 출력
- 중요 규칙: `"key"는 실제 코드 진행의 루트 키와 일치해야 함`

### 로컬 song-db (`song-db.ts`)
- 영어 10곡: Hotel California, Yesterday, Wonderwall, Let It Be, Imagine, Sweet Home Alabama, House of the Rising Sun, Wish You Were Here, Bohemian Rhapsody, Knockin' on Heaven's Door, Take Me Home Country Roads
- 일본어 7곡: 夜に駆ける(YOASOBI), うっせぇわ(Ado), Lemon(米津玄師), 紅蓮華(LiSA), 愛にできることはまだあるかい, カタオモイ, シネマ
- `searchSongDb(query)` → 키워드 매칭 (stopwords 필터링) → 해시 fallback

---

## 환경 변수 (`.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://fgywbfeeangvtuhazdmc.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
WEBHOOK_SECRET=...
OPENAI_API_KEY=sk-proj-...     # GPT-4o 코드 생성
# ANTHROPIC_API_KEY=...        # Claude Haiku fallback (선택)
# CHORDIFY_API_KEY=...         # Chordify API (선택)
```

---

## 알려진 제약 및 버그 픽스 이력

### 제약
- **Ultimate Guitar**: Cloudflare로 Node.js 서버에서 완전 차단 (403). 브라우저에서만 동작. `ug-api.ts`는 비기능 상태.
- **Chordify**: 공개 API 없음. 키가 없으면 사용 불가.
- **Node.js fetch (undici)**: OpenAI API 호출 시 타임아웃 발생 → `https` 모듈로 교체 필요.
- **V: 드라이브**: Next.js webpack이 EISDIR 오류 발생 → `run-build.js`가 webpack config 패치, `next.config.ts`에 `cache:false`/`symlinks:false` 설정.

### 주요 버그 픽스
- **모든 곡 동일 코드**: YOASOBI 목 데이터가 모든 검색에 반환됨 → `song-db.ts`로 대체
- **Zod null→undefined**: `searchParams.get('page') ?? undefined` 필요 (`?? null` 쓰면 Zod `.default(1)` 미동작)
- **MIDI 재생**: Tone.js PolySynth 코드 합성 fallback 추가 (`useMidiPlayer.ts`)
- **song-db 불량 매칭**: stopwords("of","the","a","in") 필터링, 최소 단어 길이 3자
- **Chordu BPM float → DB INTEGER**: chordu가 `bpm: 125.9` (float)을 반환 → Supabase INTEGER 컬럼 저장 실패 → `createSheetInsert`에서 `Math.round(params.bpm)` 적용
- **한국어 URL 인코딩**: chordu 상세 페이지 링크에 한국어 포함 시 Node.js `https.request` 에러 → `encodePath()` 함수로 비-ASCII 문자 percent-encoding
- **AI 악보 짧은 구간**: AI 프롬프트가 "4-6 sections, 2초/코드" 지시 → 18초짜리 악보 생성 → 각 코드=1 BAR (4×60/BPM초), 최소 7 섹션, 섹션당 8마디로 수정 (3-5분 커버)
- **서버 hot-reload 실패**: 새 모듈 import 추가 시 기존 서버 재시작 필요. touch로는 부족 → PID 찾아 kill 후 재시작
- **Chordu 낮은 매칭 점수**: `matchScore < 0.5`인 경우 엉뚱한 곡을 캐시에 저장 → `chordu-scraper.ts`에 `MIN_SCORE = 0.5` 임계값 추가
- **song-db 추가**: 모르는 사람 (자이언티, Capo 2, C-Em-Am-F-G, BPM78, 9섹션)

---

## 개발 워크플로

### 서버 시작
```bash
npm run dev
# → http://localhost:3001
```

### Supabase 캐시 관리
```bash
# 특정 곡 캐시 삭제
curl -X DELETE "https://fgywbfeeangvtuhazdmc.supabase.co/rest/v1/guitar_sheets?title=eq.TITLE" \
  -H "apikey: <SUPABASE_SERVICE_ROLE_KEY>" \
  -H "Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>"

# 전체 캐시 삭제
curl -X DELETE "https://fgywbfeeangvtuhazdmc.supabase.co/rest/v1/guitar_sheets?id=neq.00000000-0000-0000-0000-000000000000" \
  -H "apikey: <SUPABASE_SERVICE_ROLE_KEY>" \
  -H "Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>"
```

### Chordu 스크래핑 테스트
```bash
# 1. 검색 결과 확인
curl -s "https://chordu.com/search?q=hotel+california" > test.html
# → __NEXT_DATA__._pageData.tracks 에서 결과 확인

# 2. 상세 페이지 확인
curl -s "https://chordu.com/{link}" > detail.html
# → __NEXT_DATA__._initialStoreState.chordObject 에서 코드 확인
```

---

## 구현 예정 / 미구현 기능

- [ ] 오디오→MIDI 변환 (백엔드 연동 필요)
- [ ] 가사 싱크 (현재 더미 데이터)
- [ ] 사용자 인증 / 프로필
- [ ] 즐겨찾기 실제 동작 (DB 스키마 준비됨)
- [ ] 일본어 발음 변환 (kuroshiro 설치됨, 라우트 구현됨)
