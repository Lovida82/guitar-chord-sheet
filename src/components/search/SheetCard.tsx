'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { SheetSummary } from '@/types/database';
import { getDifficultyLabel, getDifficultyStars, getInstrumentLabel } from '@/utils/chord-renderer';

interface SheetCardProps {
  sheet: SheetSummary;
  isFavorited?: boolean;
  onFavoriteToggle?: (id: string) => void;
  compact?: boolean;
}

export default function SheetCard({
  sheet,
  isFavorited = false,
  onFavoriteToggle,
  compact = false,
}: SheetCardProps) {
  const [optimisticFav, setOptimisticFav] = useState(isFavorited);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOptimisticFav((prev) => !prev);
    onFavoriteToggle?.(sheet.id);
  };

  const diffLabel = getDifficultyLabel(sheet.difficulty);
  const diffStars = getDifficultyStars(sheet.difficulty);
  const instrLabel = getInstrumentLabel(sheet.instrument);

  return (
    <Link
      href={`/sheet/${sheet.id}`}
      className="sheet-card group relative flex flex-col gap-2"
      aria-label={`${sheet.title} - ${sheet.artist}, ${diffLabel}, BPM ${sheet.bpm}`}
    >
      {/* 즐겨찾기 버튼 */}
      {onFavoriteToggle && (
        <button
          type="button"
          onClick={handleFavoriteClick}
          className={`absolute top-3 right-3 p-1.5 rounded-full transition-colors z-10 ${
            optimisticFav
              ? 'text-red-500 bg-red-50 hover:bg-red-100'
              : 'text-gray-300 hover:text-red-400 hover:bg-gray-100'
          }`}
          aria-label={optimisticFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
          aria-pressed={optimisticFav}
        >
          <HeartIcon className="w-4 h-4" filled={optimisticFav} />
        </button>
      )}

      {/* 제목 & 아티스트 */}
      <div className="pr-8">
        <h3
          className={`font-semibold text-gray-900 group-hover:text-primary-600 transition-colors leading-tight ${
            compact ? 'text-sm' : 'text-base'
          }`}
          lang="ja"
        >
          {sheet.title}
        </h3>
        <p className={`text-gray-500 mt-0.5 ${compact ? 'text-xs' : 'text-sm'}`}>
          {sheet.artist}
        </p>
      </div>

      {/* 메타 정보 */}
      <div className="flex flex-wrap items-center gap-2">
        {/* 난이도 뱃지 */}
        <span
          className={`difficulty-badge ${sheet.difficulty}`}
          aria-label={`난이도: ${diffLabel}`}
        >
          {diffLabel}
        </span>

        {/* BPM */}
        <span className="text-xs font-mono text-gray-500" aria-label={`BPM: ${sheet.bpm}`}>
          BPM {sheet.bpm}
        </span>

        {/* 키 */}
        {sheet.key && (
          <span className="text-xs text-gray-500" aria-label={`조성: ${sheet.key}`}>
            {sheet.key}
          </span>
        )}
      </div>

      {/* 하단: 악기 + 출처 */}
      {!compact && (
        <div className="flex items-center justify-between mt-auto pt-1 border-t border-gray-100">
          <span className="text-xs text-gray-400">{instrLabel}</span>
          <span className="text-xs text-gray-400 capitalize">{sheet.source}</span>
        </div>
      )}

      {/* 별점 */}
      {!compact && (
        <div className="text-xs text-yellow-500" aria-label={`난이도 별점: ${diffStars}`} aria-hidden="true">
          {diffStars}
        </div>
      )}
    </Link>
  );
}

function HeartIcon({ className, filled }: { className?: string; filled?: boolean }) {
  if (filled) {
    return (
      <svg className={className} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
    </svg>
  );
}
