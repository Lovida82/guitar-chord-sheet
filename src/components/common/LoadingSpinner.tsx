interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  message?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
};

export default function LoadingSpinner({
  size = 'md',
  message,
  className = '',
}: LoadingSpinnerProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${className}`}
      role="status"
      aria-live="polite"
    >
      <svg
        className={`${SIZE_MAP[size]} animate-spin text-primary-500`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      {message && (
        <p className="text-sm text-gray-500 animate-pulse">{message}</p>
      )}
      <span className="sr-only">{message ?? '로딩 중...'}</span>
    </div>
  );
}

// 페이지 전체 로딩 오버레이
export function LoadingOverlay({ message = '로딩 중...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <LoadingSpinner size="lg" message={message} />
    </div>
  );
}

// 인라인 스켈레톤 카드
export function SkeletonCard() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
      <div className="h-5 bg-gray-200 rounded w-3/4 mb-3" />
      <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
      <div className="flex gap-2 mt-3">
        <div className="h-5 bg-gray-200 rounded-full w-16" />
        <div className="h-5 bg-gray-200 rounded-full w-12" />
      </div>
    </div>
  );
}

// 악보 뷰어 스켈레톤
export function SheetViewerSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      {/* 헤더 */}
      <div className="space-y-2">
        <div className="h-8 bg-gray-200 rounded w-2/3" />
        <div className="h-5 bg-gray-200 rounded w-1/3" />
        <div className="flex gap-3 mt-3">
          <div className="h-5 bg-gray-200 rounded-full w-20" />
          <div className="h-5 bg-gray-200 rounded-full w-16" />
          <div className="h-5 bg-gray-200 rounded-full w-24" />
        </div>
      </div>
      {/* 코드 다이어그램 */}
      <div className="flex gap-3 overflow-x-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="w-24 h-28 bg-gray-200 rounded-lg flex-shrink-0" />
        ))}
      </div>
      {/* 악보 섹션 */}
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="h-6 bg-gray-200 rounded w-24" />
          <div className="space-y-1">
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="h-10 bg-gray-100 rounded" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
