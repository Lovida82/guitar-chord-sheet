import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'GuitarCode - 기타/우쿨렐레 코드 악보 검색',
    template: '%s | GuitarCode',
  },
  description:
    '기타/우쿨렐레 코드 악보를 검색하고, 일본어 가사 발음을 확인하고, MIDI로 연주해 보세요. J-POP 기타 학습자를 위한 종합 악보 플랫폼.',
  keywords: ['기타 코드', '우쿨렐레 코드', 'J-POP 악보', '코드 악보', '기타 배우기', 'guitar chord'],
  authors: [{ name: 'GuitarCode' }],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: 'GuitarCode',
    title: 'GuitarCode - 기타/우쿨렐레 코드 악보 검색',
    description: '기타/우쿨렐레 코드 악보를 검색하고, 일본어 가사 발음을 확인하고, MIDI로 연주해 보세요.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
  themeColor: '#c25a00',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;600;700&family=Noto+Serif+KR:wght@400;600;700&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-gray-50 font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
