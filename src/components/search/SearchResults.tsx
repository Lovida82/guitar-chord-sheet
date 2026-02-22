'use client';

import type { SheetSummary } from '@/types/database';
import SheetCard from './SheetCard';
import LoadingSpinner, { SkeletonCard } from '@/components/common/LoadingSpinner';
import { ErrorMessage } from '@/components/common/ErrorBoundary';

interface SearchResultsProps {
  results: SheetSummary[];
  total: number;
  isLoading: boolean;
  error: string | null;
  hasSearched: boolean;
  query: string;
  onLoadMore?: () => void;
  hasMore: boolean;
  favoritedIds?: Set<string>;
  onFavoriteToggle?: (id: string) => void;
}

export default function SearchResults({
  results,
  total,
  isLoading,
  error,
  hasSearched,
  query,
  onLoadMore,
  hasMore,
  favoritedIds = new Set(),
  onFavoriteToggle,
}: SearchResultsProps) {
  // 초기 상태
  if (!hasSearched && !isLoading) {
    return null;
  }

  // 로딩 중 (첫 검색)
  if (isLoading && results.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-5 w-32 bg-gray-200 animate-pulse rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  // 오류
  if (error && results.length === 0) {
    return <ErrorMessage message={error} />;
  }

  // 검색 결과 없음
  if (hasSearched && !isLoading && results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg
            className="w-8 h-8 text-gray-400"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <h3 className="font-semibold text-gray-900 mb-2">검색 결과가 없습니다</h3>
        <p className="text-gray-500 text-sm max-w-sm">
          &ldquo;<span className="font-medium">{query}</span>&rdquo;에 대한 악보를 찾을 수 없습니다.
          다른 검색어로 시도해 보세요.
        </p>
        <div className="mt-4 text-sm text-gray-400">
          <p>검색 팁:</p>
          <ul className="list-disc list-inside text-left mt-1 space-y-1">
            <li>곡 제목 또는 아티스트명으로 검색</li>
            <li>한국어, 영어, 일본어 모두 지원</li>
            <li>일부 키워드만 입력해 보세요</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 결과 수 */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          <span className="font-medium text-gray-900">{total.toLocaleString()}건</span>의 결과
          {query && (
            <span>
              {' '}
              — &ldquo;<span className="font-medium">{query}</span>&rdquo;
            </span>
          )}
        </p>
        {error && (
          <p className="text-xs text-red-500">{error}</p>
        )}
      </div>

      {/* 결과 그리드 */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        role="list"
        aria-label="검색 결과"
      >
        {results.map((sheet) => (
          <div key={sheet.id} role="listitem">
            <SheetCard
              sheet={sheet}
              isFavorited={favoritedIds.has(sheet.id)}
              onFavoriteToggle={onFavoriteToggle}
            />
          </div>
        ))}

        {/* 추가 로딩 스켈레톤 */}
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <div key={`skeleton-${i}`} role="listitem">
              <SkeletonCard />
            </div>
          ))}
      </div>

      {/* 더 보기 버튼 */}
      {hasMore && !isLoading && onLoadMore && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={onLoadMore}
            className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            더 보기 ({results.length}/{total})
          </button>
        </div>
      )}

      {/* 마지막 로딩 */}
      {isLoading && results.length > 0 && (
        <div className="flex justify-center pt-4">
          <LoadingSpinner size="sm" />
        </div>
      )}
    </div>
  );
}
