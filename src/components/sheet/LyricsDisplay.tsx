'use client';

import { useCallback } from 'react';
import type { LyricLine } from '@/types/database';

interface LyricsDisplayProps {
  lines: LyricLine[];
  showPronunciation: boolean;
  currentTick?: number;
  onLineClick?: (sectionIndex: number) => void;
}

export default function LyricsDisplay({
  lines,
  showPronunciation,
  currentTick,
  onLineClick,
}: LyricsDisplayProps) {
  if (!lines || lines.length === 0) return null;

  return (
    <div className="space-y-0.5">
      {lines.map((line, idx) => (
        <LyricLineItem
          key={idx}
          line={line}
          showPronunciation={showPronunciation}
          isHighlighted={
            currentTick !== undefined &&
            // 간단한 하이라이트: 현재 섹션의 가사 강조
            false // 실제 tick 연동은 SheetViewer에서 처리
          }
          onLineClick={onLineClick}
        />
      ))}
    </div>
  );
}

interface LyricLineItemProps {
  line: LyricLine;
  showPronunciation: boolean;
  isHighlighted: boolean;
  onLineClick?: (sectionIndex: number) => void;
}

function LyricLineItem({ line, showPronunciation, isHighlighted, onLineClick }: LyricLineItemProps) {
  const handleClick = useCallback(() => {
    onLineClick?.(line.sectionIndex);
  }, [line.sectionIndex, onLineClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onLineClick?.(line.sectionIndex);
      }
    },
    [line.sectionIndex, onLineClick],
  );

  if (!line.text.trim()) {
    return <div className="h-4" />;
  }

  return (
    <div
      className={`lyric-line-item px-2 py-1 rounded cursor-pointer transition-colors touch-manipulation ${
        isHighlighted
          ? 'lyric-highlighted bg-primary-100'
          : 'hover:bg-gray-50 active:bg-gray-100'
      } ${onLineClick ? 'cursor-pointer' : 'cursor-default'}`}
      onClick={onLineClick ? handleClick : undefined}
      onKeyDown={onLineClick ? handleKeyDown : undefined}
      tabIndex={onLineClick ? 0 : undefined}
      role={onLineClick ? 'button' : undefined}
      aria-label={onLineClick ? `${line.text} 구절 재생` : undefined}
    >
      {showPronunciation && line.pronunciation ? (
        <PronunciationLine
          original={line.text}
          pronunciation={line.pronunciation}
        />
      ) : (
        <PlainLyricLine text={line.text} />
      )}
    </div>
  );
}

// ── 발음 표시가 있는 가사 줄 ─────────────────────────────
function PronunciationLine({
  original,
  pronunciation,
}: {
  original: string;
  pronunciation: string;
}) {
  // 문자 단위로 루비 텍스트 생성
  // 실제 토큰 데이터가 있다면 더 정확하게 처리 가능
  // 여기서는 간단히 원문 위에 발음 전체를 표시
  return (
    <div className="lyric-text flex flex-wrap items-end gap-0">
      <ruby className="lyric-text text-gray-900" lang="ja">
        <span>{original}</span>
        <rt
          className={`text-primary-600 transition-opacity duration-200 ${
            pronunciation ? 'opacity-100' : 'opacity-0'
          }`}
          lang="ko"
        >
          {pronunciation}
        </rt>
      </ruby>
    </div>
  );
}

// ── 일반 가사 줄 ─────────────────────────────────────────
function PlainLyricLine({ text }: { text: string }) {
  return (
    <p className="lyric-text text-gray-900" lang="ja">
      {text}
    </p>
  );
}
