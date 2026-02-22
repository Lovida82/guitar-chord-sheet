'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import MobileTabBar from '@/components/common/MobileTabBar';
import SheetCard from '@/components/search/SheetCard';
import LoadingSpinner, { SkeletonCard } from '@/components/common/LoadingSpinner';
import type { SheetSummary } from '@/types/database';

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<SheetSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favoritedIds, setFavoritedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // API 호출 시도
      const res = await fetch('/api/favorites');

      if (res.status === 401) {
        // 비로그인: 로컬스토리지에서 읽기
        const stored = localStorage.getItem('guitarcode-favorites');
        const ids: string[] = stored ? JSON.parse(stored) : [];

        if (ids.length === 0) {
          setFavorites([]);
          setFavoritedIds(new Set());
          setIsLoading(false);
          return;
        }

        // 각 악보 상세 조회
        const sheetPromises = ids.slice(0, 10).map((id) =>
          fetch(`/api/sheets/${id}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => data?.sheet as SheetSummary | null)
            .catch(() => null),
        );

        const sheets = (await Promise.all(sheetPromises)).filter(Boolean) as SheetSummary[];
        setFavorites(sheets);
        setFavoritedIds(new Set(ids));
      } else if (res.ok) {
        const data = await res.json();
        const sheets: SheetSummary[] = data.data ?? [];
        setFavorites(sheets);
        setFavoritedIds(new Set(sheets.map((s) => s.id)));
      } else {
        throw new Error('즐겨찾기를 불러올 수 없습니다.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFavoriteToggle = async (sheetId: string) => {
    const isCurrentlyFavorited = favoritedIds.has(sheetId);

    // 낙관적 업데이트
    setFavoritedIds((prev) => {
      const next = new Set(prev);
      if (isCurrentlyFavorited) {
        next.delete(sheetId);
      } else {
        next.add(sheetId);
      }
      return next;
    });

    if (isCurrentlyFavorited) {
      setFavorites((prev) => prev.filter((s) => s.id !== sheetId));
    }

    // 로컬스토리지 업데이트
    try {
      const stored = localStorage.getItem('guitarcode-favorites');
      const ids: string[] = stored ? JSON.parse(stored) : [];
      const updated = isCurrentlyFavorited
        ? ids.filter((id) => id !== sheetId)
        : [...ids, sheetId];
      localStorage.setItem('guitarcode-favorites', JSON.stringify(updated));
    } catch { /* noop */ }

    // API 호출
    try {
      if (isCurrentlyFavorited) {
        await fetch(`/api/favorites/${sheetId}`, { method: 'DELETE' });
      } else {
        await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sheetId }),
        });
      }
    } catch { /* noop */ }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header backHref="/" />

      <main className="flex-1 pb-24 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* 페이지 제목 */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-900 font-serif">내 악보</h1>
            {favorites.length > 0 && (
              <span className="text-sm text-gray-500">{favorites.length}곡</span>
            )}
          </div>

          {/* 로딩 */}
          {isLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {/* 오류 */}
          {error && !isLoading && (
            <div className="text-center py-8">
              <p className="text-red-500 mb-4">{error}</p>
              <button
                type="button"
                onClick={loadFavorites}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600"
              >
                다시 시도
              </button>
            </div>
          )}

          {/* 비어있음 */}
          {!isLoading && !error && favorites.length === 0 && (
            <EmptyFavorites />
          )}

          {/* 즐겨찾기 목록 */}
          {!isLoading && favorites.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {favorites.map((sheet) => (
                <SheetCard
                  key={sheet.id}
                  sheet={sheet}
                  isFavorited={favoritedIds.has(sheet.id)}
                  onFavoriteToggle={handleFavoriteToggle}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
      <MobileTabBar />
    </div>
  );
}

function EmptyFavorites() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6">
        <svg
          className="w-10 h-10 text-gray-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
        </svg>
      </div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">저장된 악보가 없습니다</h2>
      <p className="text-gray-500 mb-6 max-w-sm">
        악보를 검색하고 하트 버튼을 눌러 즐겨찾기에 추가하세요.
        최대 10개까지 저장됩니다.
      </p>
      <Link
        href="/"
        className="px-6 py-2.5 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors"
      >
        악보 검색하기
      </Link>
    </div>
  );
}
