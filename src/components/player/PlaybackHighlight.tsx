'use client';

import type { SheetSection } from '@/types/database';

interface PlaybackHighlightProps {
  sections: SheetSection[];
  currentSectionIndex: number;
  isPlaying: boolean;
}

export default function PlaybackHighlight({
  sections,
  currentSectionIndex,
  isPlaying,
}: PlaybackHighlightProps) {
  const currentSection = sections[currentSectionIndex];

  if (!currentSection || !isPlaying) return null;

  return (
    <div
      className="flex items-center gap-2 text-sm text-blue-600 font-medium py-1 px-3 bg-blue-50 rounded-full"
      role="status"
      aria-live="polite"
      aria-label={`현재 재생 중: ${currentSection.label}`}
    >
      {/* 재생 중 애니메이션 인디케이터 */}
      <span className="flex gap-0.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="inline-block w-1 bg-blue-500 rounded-full animate-pulse"
            style={{
              height: `${8 + i * 3}px`,
              animationDelay: `${i * 0.15}s`,
              alignSelf: 'flex-end',
            }}
          />
        ))}
      </span>
      <span>재생 중: {currentSection.label}</span>
    </div>
  );
}
