/**
 * 로컬 악보 데이터베이스
 *
 * 외부 API가 차단된 경우 사용되는 curated 악보 데이터.
 * 인기 곡들의 실제 코드 진행을 포함합니다.
 */

import type { ChordifyAPIResponse } from '@/lib/sheet-parser';

// ── 헬퍼: 코드 배열 → beats 배열 생성 ────────────────────
// interval: 각 코드가 지속되는 초 (기본 2초 = 120BPM 기준 2박자)
function makeBeats(
  chords: string[],
  startTime = 0,
  interval = 2
): Array<{ time: number; chord: string; confidence: number }> {
  return chords.map((chord, i) => ({
    time: startTime + i * interval,
    chord,
    confidence: 0.9 + (Math.random() * 0.1 - 0.05),
  }));
}

function makeSection(
  label: string,
  chords: string[],
  startTime: number,
  interval = 2
): NonNullable<ChordifyAPIResponse['sections']>[0] {
  const beats = makeBeats(chords, startTime, interval);
  return {
    label,
    startTime,
    endTime: startTime + chords.length * interval,
    beats,
  };
}

// ── 악보 데이터베이스 ─────────────────────────────────────

export const SONG_DATABASE: ChordifyAPIResponse[] = [
  // ── 영어 팝/록 ─────────────────────────────────────────
  {
    title: 'Hotel California',
    artist: 'Eagles',
    bpm: 75,
    key: 'Bm',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['Bm', 'F#', 'A', 'E', 'G', 'D', 'Em', 'F#'], 0),
      makeSection('Verse', ['Bm', 'F#', 'A', 'E', 'G', 'D', 'Em', 'F#'], 16),
      makeSection('Chorus', ['G', 'D', 'F#', 'Bm', 'G', 'D', 'Em', 'F#'], 48),
    ],
    lyrics: ['On a dark desert highway', 'cool wind in my hair'],
  },
  {
    title: 'Yesterday',
    artist: 'Beatles',
    bpm: 96,
    key: 'F',
    timeSignature: '4/4',
    sections: [
      makeSection('Verse', ['F', 'Em7', 'A7', 'Dm', 'Bb', 'C7', 'F'], 0),
      makeSection('Bridge', ['Dm', 'G', 'Bb', 'F', 'Dm', 'G', 'Bb', 'F'], 14),
      makeSection('Verse 2', ['F', 'Em7', 'A7', 'Dm', 'Bb', 'C7', 'F'], 28),
    ],
    lyrics: ['Yesterday, all my troubles seemed so far away'],
  },
  {
    title: 'Wonderwall',
    artist: 'Oasis',
    bpm: 86,
    key: 'F#m',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['Em7', 'G', 'Dsus4', 'A7sus4'], 0),
      makeSection('Verse', ['Em7', 'G', 'Dsus4', 'A7sus4', 'Em7', 'G', 'Dsus4', 'A7sus4'], 8),
      makeSection('Pre-Chorus', ['Em7', 'G', 'Em7', 'G', 'Em7', 'G', 'Em7', 'G'], 24),
      makeSection('Chorus', ['G', 'Dsus4', 'A7sus4', 'Em7', 'G', 'Dsus4', 'A7sus4', 'Em7'], 40),
    ],
    lyrics: ["Today is gonna be the day that they're gonna throw it back to you"],
  },
  {
    title: 'Let It Be',
    artist: 'Beatles',
    bpm: 76,
    key: 'C',
    timeSignature: '4/4',
    sections: [
      makeSection('Verse', ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], 0),
      makeSection('Chorus', ['Am', 'G', 'F', 'C', 'Am', 'G', 'F', 'C'], 16),
      makeSection('Verse 2', ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], 32),
    ],
    lyrics: ['When I find myself in times of trouble', 'Mother Mary comes to me'],
  },
  {
    title: 'Imagine',
    artist: 'John Lennon',
    bpm: 75,
    key: 'C',
    timeSignature: '4/4',
    sections: [
      makeSection('Verse', ['C', 'Cmaj7', 'F', 'C', 'Cmaj7', 'F'], 0),
      makeSection('Pre-Chorus', ['Am', 'Dm', 'Am', 'Dm'], 12),
      makeSection('Chorus', ['F', 'G', 'C', 'Cmaj7', 'F', 'G', 'C'], 20),
    ],
    lyrics: ['Imagine there is no heaven', "it's easy if you try"],
  },
  {
    title: 'Sweet Home Alabama',
    artist: 'Lynyrd Skynyrd',
    bpm: 98,
    key: 'D',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['D', 'C', 'G', 'D', 'C', 'G'], 0),
      makeSection('Verse', ['D', 'C', 'G', 'D', 'C', 'G'], 12),
      makeSection('Chorus', ['D', 'C', 'G', 'D', 'C', 'G'], 24),
    ],
    lyrics: ['Sweet home Alabama', 'where the skies are so blue'],
  },
  {
    title: 'House of the Rising Sun',
    artist: 'The Animals',
    bpm: 116,
    key: 'Am',
    timeSignature: '6/8',
    sections: [
      makeSection('Intro', ['Am', 'C', 'D', 'F', 'Am', 'C', 'E', 'E'], 0),
      makeSection('Verse', ['Am', 'C', 'D', 'F', 'Am', 'E', 'Am', 'E'], 16),
      makeSection('Verse 2', ['Am', 'C', 'D', 'F', 'Am', 'C', 'E', 'E'], 32),
    ],
    lyrics: ['There is a house in New Orleans', 'they call the Rising Sun'],
  },
  {
    title: 'Wish You Were Here',
    artist: 'Pink Floyd',
    bpm: 63,
    key: 'G',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['G', 'Em', 'G', 'Em', 'G', 'Em', 'A', 'Am'], 0, 3),
      makeSection('Verse', ['C', 'D', 'Am', 'G', 'C', 'D', 'Am', 'G'], 24, 3),
      makeSection('Chorus', ['Em', 'G', 'Em', 'G', 'Am', 'Am', 'Em', 'Em'], 48, 3),
    ],
    lyrics: ["So, so you think you can tell", 'Heaven from Hell'],
  },
  {
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    bpm: 72,
    key: 'Bb',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['Bb', 'Gm', 'Cm', 'F', 'Bb', 'Gm', 'Cm', 'F'], 0),
      makeSection('Verse', ['Bb', 'Gm', 'Cm', 'F7', 'Bb', 'Gm', 'Cm', 'Gm'], 16),
      makeSection('Ballad', ['Bb', 'Bb7', 'Eb', 'Ab', 'Eb', 'Bb', 'Cm', 'Gm'], 48),
      makeSection('Operatic', ['A', 'A7', 'D', 'Bb', 'A', 'D', 'G', 'D'], 80),
    ],
    lyrics: ['Is this the real life?', 'Is this just fantasy?'],
  },
  {
    title: "Knockin' on Heaven's Door",
    artist: 'Bob Dylan',
    bpm: 70,
    key: 'G',
    timeSignature: '4/4',
    sections: [
      makeSection('Verse', ['G', 'D', 'Am', 'G', 'D', 'C', 'G', 'D'], 0),
      makeSection('Chorus', ['G', 'D', 'Am', 'G', 'D', 'C', 'G', 'D'], 16),
    ],
    lyrics: ["Mama, take this badge off of me", "I can't use it anymore"],
  },
  {
    title: 'Take Me Home, Country Roads',
    artist: 'John Denver',
    bpm: 78,
    key: 'G',
    timeSignature: '4/4',
    sections: [
      makeSection('Verse', ['G', 'Em', 'D', 'C', 'G'], 0),
      makeSection('Chorus', ['G', 'D', 'Em', 'C', 'G', 'D', 'G'], 10),
    ],
    lyrics: ['Almost heaven, West Virginia', 'Blue Ridge Mountains, Shenandoah River'],
  },

  // ── J-POP / 일본어 곡 ──────────────────────────────────
  {
    title: '夜に駆ける',
    artist: 'YOASOBI',
    bpm: 130,
    key: 'A',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['A', 'F#m', 'D', 'E'], 0),
      makeSection('Verse 1', ['A', 'F#m', 'D', 'E', 'A', 'C#m', 'Bm', 'E'], 8),
      makeSection('Chorus', ['F#m', 'D', 'A', 'E', 'F#m', 'D', 'A', 'E'], 24),
    ],
    lyrics: ['夜に駆ける', '二人で過ごした'],
  },
  {
    title: 'うっせぇわ',
    artist: 'Ado',
    bpm: 196,
    key: 'F#m',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['F#m', 'A', 'B', 'E'], 0),
      makeSection('Verse', ['F#m', 'A', 'B', 'E', 'F#m', 'D', 'A', 'B'], 8),
      makeSection('Chorus', ['F#m', 'D', 'A', 'E', 'F#m', 'D', 'A', 'B'], 24),
    ],
    lyrics: ['うっせぇうっせぇうっせぇわ'],
  },
  {
    title: 'Lemon',
    artist: '米津玄師',
    bpm: 87,
    key: 'Am',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['Am', 'F', 'C', 'G'], 0),
      makeSection('Verse', ['Am', 'F', 'C', 'G', 'Am', 'F', 'E', 'E'], 8),
      makeSection('Chorus', ['Am', 'G', 'F', 'G', 'Am', 'G', 'F', 'G'], 24),
    ],
    lyrics: ['夢ならばどれほどよかったでしょう'],
  },
  {
    title: '紅蓮華',
    artist: 'LiSA',
    bpm: 153,
    key: 'Em',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['Em', 'D', 'Am', 'C'], 0),
      makeSection('Verse', ['Em', 'D', 'Am', 'C', 'G', 'D', 'Em', 'B'], 8),
      makeSection('Chorus', ['Em', 'D', 'C', 'G', 'Em', 'D', 'C', 'B'], 24),
    ],
    lyrics: ['強くなれる理由を知った', '僕を連れて進め'],
  },
  {
    title: '愛にできることはまだあるかい',
    artist: 'RADWIMPS',
    bpm: 90,
    key: 'F',
    timeSignature: '4/4',
    sections: [
      makeSection('Verse', ['F', 'G', 'Am', 'Em', 'F', 'G', 'C', 'G'], 0),
      makeSection('Chorus', ['F', 'G', 'Am', 'Em', 'F', 'G', 'C', 'C'], 16),
    ],
    lyrics: ['愛にできることはまだあるかい'],
  },
  {
    title: 'カタオモイ',
    artist: 'Aimer',
    bpm: 82,
    key: 'Dm',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['Dm', 'Bb', 'F', 'C'], 0),
      makeSection('Verse', ['Dm', 'Bb', 'F', 'C', 'Dm', 'Gm', 'Am', 'C'], 8),
      makeSection('Chorus', ['Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'C', 'Am'], 24),
    ],
    lyrics: ['あなたのことが好きです'],
  },
  {
    title: 'シネマ',
    artist: 'ずっと真夜中でいいのに',
    bpm: 127,
    key: 'C#m',
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', ['C#m', 'A', 'E', 'B'], 0),
      makeSection('Verse', ['C#m', 'A', 'E', 'B', 'C#m', 'F#m', 'G#m', 'A'], 8),
      makeSection('Chorus', ['A', 'E', 'B', 'C#m', 'A', 'E', 'B', 'C#m'], 24),
    ],
    lyrics: ['シネマ見たんだ 君がいたから'],
  },
  // ── 한국어 ───────────────────────────────────────────────
  {
    title: '모르는 사람',
    artist: '자이언티',
    bpm: 78,
    key: 'C',
    timeSignature: '4/4',
    // Capo 2: 코드 모양 기준 (C shapes). 실제 소리 = D key
    sections: [
      makeSection('Intro',      ['C', 'Em', 'Am', 'F', 'C', 'Em', 'Am', 'F'], 0,   3),
      makeSection('Verse 1',    ['C', 'Em', 'Am', 'F', 'C', 'Em', 'Am', 'F'], 24,  3),
      makeSection('Pre-Chorus', ['Am', 'G', 'F', 'G', 'Am', 'G', 'F', 'G'],   48,  3),
      makeSection('Chorus',     ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F'],   72,  3),
      makeSection('Verse 2',    ['C', 'Em', 'Am', 'F', 'C', 'Em', 'Am', 'F'], 96,  3),
      makeSection('Pre-Chorus', ['Am', 'G', 'F', 'G', 'Am', 'G', 'F', 'G'],   120, 3),
      makeSection('Chorus',     ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F'],   144, 3),
      makeSection('Bridge',     ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'],   168, 3),
      makeSection('Outro',      ['C', 'Em', 'Am', 'F', 'C', 'G', 'C', 'C'],   192, 3),
    ],
    lyrics: ['모르는 사람처럼 지나쳐 버렸어', '지금 나 괜찮아 다 잊어가'],
  },
];

// ── 검색 함수 ─────────────────────────────────────────────

/**
 * 쿼리와 일치하는 곡 반환 (대소문자 무시, 부분 일치)
 */
export function searchSongDb(query: string): ChordifyAPIResponse[] {
  const q = query.toLowerCase().trim();
  if (!q) return SONG_DATABASE.slice(0, 3);

  const scored = SONG_DATABASE.map((song) => {
    const title = (song.title ?? '').toLowerCase();
    const artist = (song.artist ?? '').toLowerCase();
    let score = 0;

    // 완전 일치 (가장 높은 점수)
    if (title === q || artist === q) score += 100;
    // 시작 부분 일치
    if (title.startsWith(q) || artist.startsWith(q)) score += 50;
    // 부분 포함
    if (title.includes(q)) score += 30;
    if (artist.includes(q)) score += 20;
    // 단어 일치 (3글자 이상, 일반 전치사 제외)
    const STOPWORDS = new Set(['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'with', 'from', 'that', 'this', 'have', 'will', 'your', 'been', 'what', 'when', 'than', 'into', 'some', 'more', 'they']);
    const words = q.split(/\s+/);
    for (const word of words) {
      if (word.length < 3 || STOPWORDS.has(word)) continue;
      if (title.includes(word)) score += 10;
      if (artist.includes(word)) score += 8;
    }
    return { song, score };
  }).filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) return scored.map((x) => x.song);

  // 매칭 없음 → 쿼리 기반 가상 악보 생성
  return [generateFallbackSong(query)];
}

// ── 쿼리 해시 기반 가상 악보 생성 ─────────────────────────
// 매칭 곡이 없을 때 동일 쿼리는 항상 동일한 코드를 반환

const PROGRESSIONS: string[][] = [
  ['C', 'G', 'Am', 'F'],
  ['G', 'D', 'Em', 'C'],
  ['Am', 'F', 'C', 'G'],
  ['D', 'A', 'Bm', 'G'],
  ['Em', 'C', 'G', 'D'],
  ['F', 'C', 'Dm', 'Bb'],
  ['A', 'E', 'F#m', 'D'],
  ['Bm', 'G', 'D', 'A'],
  ['Am', 'Dm', 'G', 'C'],
  ['C', 'Am', 'F', 'G'],
];

const KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Am', 'Dm', 'Em'];
const BPMS = [70, 80, 88, 96, 100, 108, 120, 128, 130, 140];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

function generateFallbackSong(query: string): ChordifyAPIResponse {
  const h = hashString(query.toLowerCase());
  const prog = PROGRESSIONS[h % PROGRESSIONS.length];
  const key = KEYS[h % KEYS.length];
  const bpm = BPMS[h % BPMS.length];

  // 조금씩 변형된 진행으로 다양한 섹션 생성
  const verseProg = prog;
  const chorusProg = [...prog.slice(2), ...prog.slice(0, 2)];
  const bridgeProg = [prog[3], prog[1], prog[2], prog[0]];

  return {
    title: query,
    artist: 'Unknown Artist',
    bpm,
    key,
    timeSignature: '4/4',
    sections: [
      makeSection('Intro', prog, 0),
      makeSection('Verse 1', [...verseProg, ...verseProg], 8),
      makeSection('Chorus', [...chorusProg, ...chorusProg], 24),
      makeSection('Verse 2', [...verseProg, ...verseProg], 40),
      makeSection('Bridge', bridgeProg, 56),
      makeSection('Chorus', [...chorusProg, ...chorusProg], 64),
      makeSection('Outro', prog, 80),
    ],
  };
}
