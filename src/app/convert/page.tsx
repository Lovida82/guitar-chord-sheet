import type { Metadata } from 'next';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import MobileTabBar from '@/components/common/MobileTabBar';
import AudioUploader from '@/components/convert/AudioUploader';

export const metadata: Metadata = {
  title: '오디오 → MIDI 변환',
  description:
    'MP3, WAV, OGG 오디오 파일을 MIDI로 변환하세요. 악보가 없는 곡도 코드를 분석할 수 있습니다.',
};

export default function ConvertPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header backHref="/" />

      <main className="flex-1 pb-24 md:pb-8">
        {/* 페이지 헤더 */}
        <div className="bg-white border-b border-gray-200 py-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-7 h-7 text-primary-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 font-serif mb-2">
              오디오 → MIDI 변환
            </h1>
            <p className="text-gray-600">
              내 음원 파일을 업로드하면 MIDI로 변환해 드립니다.
              <br />
              악보가 없는 곡도 코드를 분석할 수 있습니다.
            </p>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          {/* 업로더 컴포넌트 */}
          <AudioUploader />

          {/* 구분선 */}
          <div className="my-8 flex items-center gap-4">
            <div className="flex-1 border-t border-gray-200" />
            <span className="text-sm text-gray-400">또는 악보와 연동</span>
            <div className="flex-1 border-t border-gray-200" />
          </div>

          {/* 악보 연동 (검색 링크) */}
          <div className="bg-gray-50 rounded-xl p-6 text-center border border-dashed border-gray-300">
            <p className="text-gray-600 mb-4">
              변환된 MIDI를 특정 악보와 연동할 수 있습니다.
            </p>
            <a
              href="/search"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary-500 hover:text-primary-600"
            >
              악보 검색으로 이동 →
            </a>
          </div>

          {/* 안내 정보 */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="text-center p-4 bg-white rounded-lg border border-gray-200">
                <div className="text-2xl mb-2" aria-hidden="true">{f.icon}</div>
                <p className="text-sm font-semibold text-gray-800">{f.title}</p>
                <p className="text-xs text-gray-500 mt-1">{f.desc}</p>
              </div>
            ))}
          </div>

          {/* 제한 안내 */}
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <h3 className="text-sm font-semibold text-amber-800 mb-2">지원 파일 형식</h3>
            <ul className="text-sm text-amber-700 space-y-1">
              <li>• 지원 형식: MP3, WAV, OGG</li>
              <li>• 최대 파일 크기: 20MB</li>
              <li>• 최대 길이: 10분</li>
              <li>• 동시 변환: 1건 (처리 중 추가 요청 불가)</li>
            </ul>
          </div>
        </div>
      </main>

      <Footer />
      <MobileTabBar />
    </div>
  );
}

const FEATURES = [
  {
    icon: '🎵',
    title: '오디오 분석',
    desc: '멜로디와 화음을 자동으로 감지합니다.',
  },
  {
    icon: '🎹',
    title: 'MIDI 생성',
    desc: '표준 MIDI 파일로 변환합니다.',
  },
  {
    icon: '📥',
    title: '즉시 다운로드',
    desc: '변환 완료 즉시 다운로드하거나 재생합니다.',
  },
];
