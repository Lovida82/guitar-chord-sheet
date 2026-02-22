import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // TypeScript 설정
  // 주의: V: 드라이브 환경에서 tsc 워커 경로 이슈로 ignoreBuildErrors 설정
  // 타입 체크는 별도 `npx tsc --noEmit`으로 수행
  typescript: {
    tsconfigPath: './tsconfig.json',
    ignoreBuildErrors: true,
  },

  // 실험적 기능
  experimental: {
    // Server Actions 지원
    serverActions: {
      allowedOrigins: [process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'],
    },
  },

  // API Routes 최대 응답 크기 (오디오 업로드 대비)
  // Vercel에서는 별도 설정 필요
  serverExternalPackages: [
    // kuroshiro + kuromoji는 Node.js 전용 패키지 (서버 사이드만)
    'kuroshiro',
    'kuroshiro-analyzer-kuromoji',
  ],

  // 이미지 최적화
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },

  // 보안 헤더 (VULN-004: CSP 추가)
  async headers() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://*.supabase.co';
    const csp = [
      "default-src 'self'",
      `connect-src 'self' ${supabaseUrl} https://fonts.googleapis.com`,
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'", // Next.js dev 필요
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      `img-src 'self' data: ${supabaseUrl}`,
      "media-src 'self' blob:",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
    ].join('; ');

    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },

  // 리다이렉트 규칙
  async redirects() {
    return [];
  },

  // Windows 특수 드라이브(V:)에서 readlink EISDIR 오류 방지
  webpack: (config) => {
    config.resolve.symlinks = false;
    // webpack 영구 캐시(snapshot 시스템) 비활성화 → readlink 호출 방지
    config.cache = false;
    return config;
  },
};

export default nextConfig;
