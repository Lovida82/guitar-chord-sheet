'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import MobileTabBar from '@/components/common/MobileTabBar';
import SearchBar from '@/components/search/SearchBar';
import SearchResults from '@/components/search/SearchResults';
import { useSearch } from '@/hooks/useSearch';
import type { Instrument } from '@/hooks/useSearch';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get('q') ?? '';
  const instrumentParam = searchParams.get('instrument') as Instrument | null;
  const instrument: Instrument = instrumentParam === 'ukulele' ? 'ukulele' : 'guitar';

  const {
    query,
    results,
    total,
    isLoading,
    error,
    hasSearched,
    setQuery,
    setInstrument,
    search,
    loadMore,
  } = useSearch(q, instrument);

  // URL 파라미터가 바뀌면 검색 실행
  useEffect(() => {
    if (q) {
      setQuery(q);
      setInstrument(instrument);
      void search(q, instrument, 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, instrument]);

  const handleSearch = (newQuery: string, newInstrument: Instrument) => {
    const params = new URLSearchParams({
      q: newQuery,
      instrument: newInstrument,
    });
    router.push(`/search?${params}`);
  };

  const hasMore = results.length < total;

  return (
    <div className="min-h-screen flex flex-col">
      <Header showSearch={false} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
        {/* 검색창 */}
        <div className="mb-8">
          <SearchBar
            defaultValue={q}
            defaultInstrument={instrument}
            onSearch={handleSearch}
          />
        </div>

        {/* 검색 결과 */}
        <SearchResults
          results={results}
          total={total}
          isLoading={isLoading}
          error={error}
          hasSearched={hasSearched}
          query={query}
          onLoadMore={loadMore}
          hasMore={hasMore}
        />
      </main>

      <Footer />
      <MobileTabBar />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
          <div className="h-12 bg-gray-200 animate-pulse rounded-lg mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 animate-pulse rounded-lg" />
            ))}
          </div>
        </main>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  );
}
