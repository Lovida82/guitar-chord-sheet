# Team Brief
> 작성: Tech Lead | 날짜: 2026-02-22

## 프로젝트 요약
기타/우쿨렐레 코드 악보를 검색·변환·표시하는 웹 애플리케이션. 사용자가 곡 제목을 입력하면 악보를 검색·취합하고, 코드 다이어그램, 난이도 조절, 일본어 발음 변환, MIDI 연동 재생 등 다양한 기능을 제공한다. 기타를 배우는 한국 사용자(특히 J-POP/일본 음악 팬)를 주요 타겟으로 한다.

## 기술 스택
- 프론트엔드: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- 백엔드: Next.js API Routes (서버리스)
- 데이터베이스: Supabase (PostgreSQL)
- 배포: Vercel
- 기타:
  - Tone.js / MIDI.js — MIDI 재생
  - @tonejs/midi — MIDI 파싱
  - kuroshiro + kuromoji — 일본어 → 한국어 발음 변환 (히라가나 → 한국어 음독)
  - Vexflow 또는 ChordJS — 코드 다이어그램 렌더링
  - basic-pitch (Python/WASM) 또는 외부 API — 오디오→MIDI 변환
  - Chordie/Ultimate-Guitar 스크래핑 또는 Chordify API — 악보 데이터 수집

## 타겟 사용자
- 주요 사용자: 기타/우쿨렐레를 배우는 한국인 (초·중급자), J-POP 팬
- 사용 환경: 웹 (데스크탑 우선, 모바일 대응)

## 핵심 요구사항 (Must Have)
1. 곡 제목 검색 → 코드 악보 검색 및 취합 표시
2. 코드 다이어그램 시각화 (기타 / 우쿨렐레 전환)
3. 일본어 가사 → 한국어 발음 변환 (번역 아닌 발음)
4. 난이도 선택 → 어려운 코드를 쉬운 대체 코드로 자동 변환
5. MIDI 파일 연동 — 악보 구절 클릭 시 해당 구간 재생
6. 오디오 파일 → MIDI 변환 기능
7. Supabase에 악보 캐싱 및 사용자 데이터 저장
8. Vercel 배포 최적화

## 추가 요구사항 (Nice to Have)
- 사용자 즐겨찾기/저장 기능
- 악보 인쇄/PDF 내보내기
- 반응형 모바일 UI

## 제약 조건
- 외부 악보 사이트 스크래핑은 법적 리스크 → Chordify API 또는 공개 데이터 우선 사용
- 오디오→MIDI 변환은 클라이언트 사이드 WASM 우선, 불가 시 Supabase Edge Function 활용
- TypeScript strict 모드 사용
- MIDI 재생: Web Audio API (Tone.js) 활용

## 기존 코드/시스템
그린필드 프로젝트 (새 Next.js 프로젝트로 시작)

## 참고 레퍼런스
- Chordify: 코드 악보 서비스 레퍼런스
- Ultimate Guitar: 악보 데이터 레퍼런스
- Tone.js docs: https://tonejs.github.io/
- kuroshiro: 일본어 텍스트 변환
- basic-pitch: Spotify 오디오→MIDI 변환 (오픈소스)

## 실행 패턴
패턴 1: 그린필드 풀스택
1. prd-writer → PRD 작성
2. ux-designer + backend-dev (병렬) → UX 명세 + API 명세
3. frontend-dev → 전체 UI 구현
4. qa-engineer + security-engineer (병렬) → 검증
