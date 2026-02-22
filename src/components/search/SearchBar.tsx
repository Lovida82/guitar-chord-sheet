'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { Instrument } from '@/hooks/useSearch';
import { useRecentSearches } from '@/hooks/useSearch';
import InstrumentToggle from '@/components/controls/InstrumentToggle';

interface SearchBarProps {
  defaultValue?: string;
  defaultInstrument?: Instrument;
  onSearch?: (query: string, instrument: Instrument) => void;
  size?: 'default' | 'hero';
  autoFocus?: boolean;
}

export default function SearchBar({
  defaultValue = '',
  defaultInstrument = 'guitar',
  onSearch,
  size = 'default',
  autoFocus = false,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);
  const [instrument, setInstrument] = useState<Instrument>(defaultInstrument);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { recentSearches, addSearch } = useRecentSearches();

  // 자동 포커스
  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  // 외부 클릭으로 드롭다운 닫기
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        !inputRef.current?.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // 자동완성 (디바운스)
  const fetchSuggestions = useCallback(async (q: string) => {
    if (!q.trim() || q.length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(q)}&instrument=${instrument}&limit=5`,
      );
      if (res.ok) {
        const data = await res.json();
        const titles: string[] = data.results
          ?.slice(0, 5)
          .map((r: { title: string; artist: string }) => `${r.title} - ${r.artist}`) ?? [];
        setSuggestions(titles);
      }
    } catch {
      setSuggestions([]);
    }
  }, [instrument]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    setIsDropdownOpen(true);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchSuggestions(val);
    }, 300);
  };

  const handleSearch = (q?: string) => {
    const searchQuery = (q ?? query).trim();
    if (!searchQuery) return;

    addSearch(searchQuery);
    setIsDropdownOpen(false);

    if (onSearch) {
      onSearch(searchQuery, instrument);
    } else {
      const params = new URLSearchParams({ q: searchQuery, instrument });
      router.push(`/search?${params}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown =
    isDropdownOpen &&
    (suggestions.length > 0 || (recentSearches.length > 0 && !query));

  return (
    <div className="w-full space-y-3">
      {/* 검색 입력창 + 버튼 */}
      <div className="relative">
        <div
          className={`flex items-center gap-2 border border-gray-300 rounded-lg bg-white shadow-sm focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-transparent transition-all ${
            size === 'hero' ? 'px-4 py-3' : 'px-3 py-2'
          }`}
        >
          <SearchIcon className={`flex-shrink-0 text-gray-400 ${size === 'hero' ? 'w-5 h-5' : 'w-4 h-4'}`} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsDropdownOpen(true)}
            placeholder="곡 제목, 아티스트명을 검색하세요"
            className={`flex-1 outline-none bg-transparent placeholder-gray-400 ${
              size === 'hero' ? 'text-lg' : 'text-base'
            }`}
            aria-label="악보 검색"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); setSuggestions([]); }}
              className="flex-shrink-0 text-gray-400 hover:text-gray-600 p-0.5 rounded"
              aria-label="검색어 지우기"
            >
              <XIcon className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSearch()}
            className={`flex-shrink-0 bg-primary-500 text-white rounded-md font-medium hover:bg-primary-600 transition-colors ${
              size === 'hero' ? 'px-4 py-2 text-sm' : 'px-3 py-1.5 text-sm'
            }`}
            aria-label="검색"
          >
            검색
          </button>
        </div>

        {/* 드롭다운 자동완성 */}
        {showDropdown && (
          <div
            ref={dropdownRef}
            className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-30 overflow-hidden"
            role="listbox"
            aria-label="검색 제안"
          >
            {/* 자동완성 결과 */}
            {suggestions.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-xs font-medium text-gray-400 bg-gray-50 border-b border-gray-100">
                  검색 결과
                </div>
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 flex items-center gap-2"
                    onClick={() => {
                      const q = s.split(' - ')[0] ?? s;
                      setQuery(q);
                      handleSearch(q);
                    }}
                    role="option"
                  >
                    <SearchSmallIcon className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* 최근 검색어 (입력이 없을 때) */}
            {!query && recentSearches.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-xs font-medium text-gray-400 bg-gray-50 border-b border-gray-100">
                  최근 검색어
                </div>
                {recentSearches.slice(0, 5).map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 flex items-center gap-2"
                    onClick={() => {
                      setQuery(s);
                      handleSearch(s);
                    }}
                    role="option"
                  >
                    <ClockIcon className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 악기 토글 */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">악기:</span>
        <InstrumentToggle value={instrument} onChange={setInstrument} size="sm" />
      </div>
    </div>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
    </svg>
  );
}

function SearchSmallIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
    </svg>
  );
}
