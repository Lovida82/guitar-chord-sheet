/**
 * 일본어 → 한국어 발음 변환 라이브러리
 *
 * kuroshiro + kuroshiro-analyzer-kuromoji 기반으로 서버 사이드에서 처리.
 * 히라가나/가타카나/한자를 한국어 발음(음독)으로 변환.
 *
 * 처리 흐름:
 * 1. kuroshiro + kuromoji로 형태소 분석 → 히라가나 변환
 * 2. 히라가나 → 한국어 발음 매핑 테이블 적용
 */

import type { LyricToken, LyricConvertLine } from '@/types/database';

// kuroshiro 동적 임포트 (ESM 전용 패키지)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let kuroshiroInstance: any = null;
let isInitialized = false;

/**
 * kuroshiro 인스턴스 초기화 (싱글턴)
 */
async function getKuroshiro() {
  if (isInitialized && kuroshiroInstance) return kuroshiroInstance;

  try {
    const Kuroshiro = (await import('kuroshiro')).default;
    const KuromojiAnalyzer = (await import('kuroshiro-analyzer-kuromoji')).default;

    kuroshiroInstance = new Kuroshiro();
    await kuroshiroInstance.init(new KuromojiAnalyzer());
    isInitialized = true;
    return kuroshiroInstance;
  } catch (error) {
    console.error('[japanese-reading] Failed to initialize kuroshiro:', error);
    throw new Error('Failed to initialize Japanese analyzer');
  }
}

/**
 * 히라가나 → 한국어 발음 매핑 테이블
 * 일본어 음절(모라)을 한국어 발음 표기로 1:1 매핑
 */
const HIRAGANA_TO_KOREAN: Record<string, string> = {
  // あ行
  あ: '아', い: '이', う: '우', え: '에', お: '오',

  // か行
  か: '카', き: '키', く: '쿠', け: '케', こ: '코',
  が: '가', ぎ: '기', ぐ: '구', げ: '게', ご: '고',

  // さ行
  さ: '사', し: '시', す: '스', せ: '세', そ: '소',
  ざ: '자', じ: '지', ず: '즈', ぜ: '제', ぞ: '조',

  // た行
  た: '타', ち: '치', つ: '츠', て: '테', と: '토',
  だ: '다', ぢ: '지', づ: '즈', で: '데', ど: '도',

  // な行
  な: '나', に: '니', ぬ: '누', ね: '네', の: '노',

  // は行
  は: '하', ひ: '히', ふ: '후', へ: '헤', ほ: '호',
  ば: '바', び: '비', ぶ: '부', べ: '베', ぼ: '보',
  ぱ: '파', ぴ: '피', ぷ: '푸', ぺ: '페', ぽ: '포',

  // ま行
  ま: '마', み: '미', む: '무', め: '메', も: '모',

  // や行
  や: '야', ゆ: '유', よ: '요',

  // ら行
  ら: '라', り: '리', る: '루', れ: '레', ろ: '로',

  // わ行
  わ: '와', を: '오', ん: '응',

  // 拗音 (きゃ行 등)
  きゃ: '캬', きゅ: '큐', きょ: '쿄',
  ぎゃ: '갸', ぎゅ: '규', ぎょ: '교',
  しゃ: '샤', しゅ: '슈', しょ: '쇼',
  じゃ: '자', じゅ: '주', じょ: '조',
  ちゃ: '차', ちゅ: '추', ちょ: '초',
  にゃ: '냐', にゅ: '뉴', にょ: '뇨',
  ひゃ: '햐', ひゅ: '휴', ひょ: '효',
  びゃ: '뱌', びゅ: '뷰', びょ: '뵤',
  ぴゃ: '퍄', ぴゅ: '퓨', ぴょ: '표',
  みゃ: '먀', みゅ: '뮤', みょ: '묘',
  りゃ: '랴', りゅ: '류', りょ: '료',

  // 특수 음절
  っ: '', // 촉음 (다음 자음 강조 → 생략 또는 앞 음절 받침 처리)
  ー: '에', // 장음 부호 → 앞 모음 연장 (간략화)
};

/**
 * 히라가나 문자열을 한국어 발음 문자열로 변환
 */
export function hiraganaToKorean(hiragana: string): string {
  let result = '';
  let i = 0;

  while (i < hiragana.length) {
    // 2글자 조합 먼저 확인 (예: しゃ, きゃ 등)
    const twoChar = hiragana.slice(i, i + 2);
    if (twoChar.length === 2 && HIRAGANA_TO_KOREAN[twoChar]) {
      result += HIRAGANA_TO_KOREAN[twoChar];
      i += 2;
      continue;
    }

    // 1글자 매핑
    const oneChar = hiragana[i];
    if (HIRAGANA_TO_KOREAN[oneChar] !== undefined) {
      // 촉음(っ) 처리: 다음 자음 반복 (간략화: 생략)
      if (oneChar === 'っ') {
        i += 1;
        continue;
      }
      result += HIRAGANA_TO_KOREAN[oneChar];
    } else {
      // 매핑 없는 문자 그대로 출력 (숫자, 영문, 구두점 등)
      result += oneChar;
    }
    i += 1;
  }

  return result;
}

/**
 * 가타카나 → 히라가나 변환
 */
export function katakanaToHiragana(katakana: string): string {
  return katakana.replace(/[\u30A1-\u30F6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

/**
 * 일본어 텍스트가 포함되어 있는지 확인
 */
export function containsJapanese(text: string): boolean {
  return /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(text);
}

/**
 * kuroshiro를 이용한 형태소 분석 및 히라가나 변환
 * 실패 시 정규식 기반 fallback 사용
 */
async function analyzeWithKuroshiro(text: string): Promise<LyricToken[]> {
  try {
    const kuroshiro = await getKuroshiro();
    const tokens: LyricToken[] = [];

    // kuroshiro의 tokenize 메서드로 형태소 분석
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tokenized = await (kuroshiro as any)._analyzer.parse(text);

    for (const token of tokenized) {
      const surface: string = token.surface_form ?? token.surface ?? '';
      let reading: string = token.reading ?? surface;

      // 가타카나 → 히라가나 변환
      reading = katakanaToHiragana(reading);

      const korean = hiraganaToKorean(reading);

      tokens.push({ surface, reading, korean });
    }

    return tokens;
  } catch (error) {
    console.warn('[japanese-reading] kuroshiro tokenize failed, using fallback:', error);
    return fallbackTokenize(text);
  }
}

/**
 * Fallback 토크나이저: 문자 단위 처리
 * kuroshiro 초기화 실패 시 사용
 */
function fallbackTokenize(text: string): LyricToken[] {
  const tokens: LyricToken[] = [];
  // 문자 단위로 처리
  const chars = [...text]; // Unicode 코드포인트 단위 분리

  let i = 0;
  while (i < chars.length) {
    const surface = chars[i];
    let reading = surface;

    // 히라가나는 그대로
    if (/[\u3040-\u309F]/.test(surface)) {
      reading = surface;
    }
    // 가타카나는 히라가나로 변환
    else if (/[\u30A0-\u30FF]/.test(surface)) {
      reading = katakanaToHiragana(surface);
    }
    // 한자 등은 변환 불가 → 원문 유지
    else {
      reading = surface;
    }

    const korean = hiraganaToKorean(reading);
    tokens.push({ surface, reading, korean });
    i++;
  }

  return tokens;
}

/**
 * 가사 한 줄을 변환
 */
export async function convertLine(text: string): Promise<LyricConvertLine> {
  if (!containsJapanese(text)) {
    // 일본어가 없는 경우 원문 그대로
    return {
      original: text,
      pronunciation: text,
      tokens: [{ surface: text, reading: text, korean: text }],
    };
  }

  const tokens = await analyzeWithKuroshiro(text);
  const pronunciation = tokens.map((t) => t.korean).join('');

  return {
    original: text,
    pronunciation,
    tokens,
  };
}

/**
 * 여러 줄의 가사를 일괄 변환
 */
export async function convertLyrics(
  lyrics: string[]
): Promise<LyricConvertLine[]> {
  const results: LyricConvertLine[] = [];

  for (const line of lyrics) {
    const converted = await convertLine(line);
    results.push(converted);
  }

  return results;
}

/**
 * 모듈 초기화 (cold start 방지용 pre-warm)
 */
export async function initializeAnalyzer(): Promise<void> {
  await getKuroshiro();
}
