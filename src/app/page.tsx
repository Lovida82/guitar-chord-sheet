import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import MobileTabBar from '@/components/common/MobileTabBar';
import SearchBar from '@/components/search/SearchBar';
import SheetCard from '@/components/search/SheetCard';
import type { SheetSummary } from '@/types/database';

export const metadata: Metadata = {
  title: 'GuitarCode - 기타/우쿨렐레 코드 악보 검색',
  description:
    'J-POP, 일본 음악 기타/우쿨렐레 코드 악보 검색. 일본어 가사 한국어 발음 변환, 난이도 조절, MIDI 연동 재생.',
};

// 인기 악보 샘플 데이터 (실제 데이터는 API에서 가져옴)
const POPULAR_SHEETS: SheetSummary[] = [
  {
    id: 'sample-1',
    title: '夜に駆ける',
    artist: 'YOASOBI',
    key: 'A',
    bpm: 132,
    difficulty: 'intermediate',
    source: 'chordify',
    instrument: 'guitar',
    cached: true,
  },
  {
    id: 'sample-2',
    title: 'あの夏へ',
    artist: '久石譲',
    key: 'C',
    bpm: 80,
    difficulty: 'beginner',
    source: 'chordify',
    instrument: 'guitar',
    cached: true,
  },
  {
    id: 'sample-3',
    title: 'RPG',
    artist: 'SEKAI NO OWARI',
    key: 'G',
    bpm: 120,
    difficulty: 'intermediate',
    source: 'chordify',
    instrument: 'both',
    cached: true,
  },
  {
    id: 'sample-4',
    title: 'いつも何度でも',
    artist: '木村弓',
    key: 'G',
    bpm: 88,
    difficulty: 'beginner',
    source: 'chordify',
    instrument: 'guitar',
    cached: true,
  },
  {
    id: 'sample-5',
    title: '紅蓮華',
    artist: 'LiSA',
    key: 'Cm',
    bpm: 184,
    difficulty: 'advanced',
    source: 'chordify',
    instrument: 'guitar',
    cached: true,
  },
  {
    id: 'sample-6',
    title: '春よ、来い',
    artist: '松任谷由実',
    key: 'F',
    bpm: 76,
    difficulty: 'beginner',
    source: 'chordify',
    instrument: 'both',
    cached: true,
  },
];

const QUICK_SEARCH_TERMS = [
  '夜に駆ける',
  'いつも何度でも',
  '紅蓮華',
  'Lemon',
  'まちがいさがし',
  'Hello, Again',
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 pb-24 md:pb-8">
        {/* 히어로 섹션 */}
        <section
          className="bg-gradient-to-b from-primary-50 to-white py-16 px-4 sm:px-6 lg:px-8"
          aria-label="검색"
        >
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-2 font-serif">
              GuitarCode
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              기타 / 우쿨렐레 코드 악보 검색
            </p>

            {/* 메인 검색창 */}
            <div className="max-w-2xl mx-auto">
              <SearchBar size="hero" autoFocus={false} />
            </div>

            {/* 빠른 검색 태그 */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {QUICK_SEARCH_TERMS.map((term) => (
                <Link
                  key={term}
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-full text-sm text-gray-600 hover:border-primary-300 hover:text-primary-600 transition-colors shadow-sm"
                  lang="ja"
                >
                  # {term}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 기능 소개 */}
        <section className="py-10 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {FEATURES.map((f) => (
                <div key={f.title} className="text-center p-4">
                  <div className="text-3xl mb-2" aria-hidden="true">{f.emoji}</div>
                  <h3 className="font-semibold text-sm text-gray-800">{f.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 인기 악보 */}
        <section className="py-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 font-serif">인기 악보</h2>
              <Link
                href="/search?q=J-POP"
                className="text-sm text-primary-500 hover:text-primary-600 font-medium"
              >
                전체 보기 →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {POPULAR_SHEETS.map((sheet) => (
                <SheetCard
                  key={sheet.id}
                  sheet={sheet}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 오디오 변환 CTA */}
        <section className="py-10 px-4 sm:px-6 lg:px-8 bg-primary-50">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-xl font-bold text-gray-900 font-serif mb-2">
              악보가 없는 곡도 변환 가능
            </h2>
            <p className="text-gray-600 mb-6">
              MP3, WAV, OGG 파일을 업로드하면 MIDI로 변환해 드립니다.
            </p>
            <Link
              href="/convert"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors shadow-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              오디오 → MIDI 변환 시작
            </Link>
          </div>
        </section>
      </main>

      <Footer />
      <MobileTabBar />
    </div>
  );
}

const FEATURES = [
  { emoji: '🎸', title: '코드 다이어그램', desc: '기타/우쿨렐레 SVG 다이어그램' },
  { emoji: '🗾', title: '일본어 발음', desc: '한국어 발음 루비 표기' },
  { emoji: '🎚️', title: '난이도 조절', desc: '초급/중급/고급 코드 변환' },
  { emoji: '🎵', title: 'MIDI 재생', desc: '구절 클릭으로 바로 재생' },
];
