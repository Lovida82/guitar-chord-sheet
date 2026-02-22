import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* 브랜드 */}
          <div className="flex items-center gap-2 text-gray-600">
            <span className="font-semibold text-primary-500">GuitarCode</span>
            <span className="text-sm">기타/우쿨렐레 코드 악보 검색</span>
          </div>

          {/* 링크 */}
          <nav className="flex items-center gap-6 text-sm text-gray-500">
            <Link href="/convert" className="hover:text-primary-500 transition-colors">
              오디오 변환
            </Link>
            <Link href="/favorites" className="hover:text-primary-500 transition-colors">
              내 악보
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary-500 transition-colors"
            >
              GitHub
            </a>
            <Link href="#" className="hover:text-primary-500 transition-colors">
              이용약관
            </Link>
          </nav>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-100 text-center text-xs text-gray-400">
          <p>J-POP / 일본 음악 기타 학습자를 위한 무료 서비스</p>
          <p className="mt-1">
            &copy; {new Date().getFullYear()} GuitarCode. MIT License.
          </p>
        </div>
      </div>
    </footer>
  );
}
