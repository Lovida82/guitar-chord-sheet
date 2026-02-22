'use client';

import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import type { SheetSection } from '@/types/database';
import { useMidiPlayer, type PlaybackState } from '@/hooks/useMidiPlayer';
import PlaybackHighlight from './PlaybackHighlight';

interface MidiPlayerProps {
  midiUrl: string | null | undefined;
  sections: SheetSection[];
  initialBpm: number;
  onTickUpdate?: (tick: number) => void;
  onSectionChange?: (index: number) => void;
}

export default function MidiPlayer({
  midiUrl,
  sections,
  initialBpm,
  onTickUpdate,
  onSectionChange,
}: MidiPlayerProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const {
    playbackState,
    currentTime,
    duration,
    currentSectionIndex,
    bpm,
    playbackRate,
    isLooping,
    errorMessage,
    formattedCurrentTime,
    formattedDuration,
    progress,
    play,
    pause,
    stop,
    seek,
    seekToSection,
    setBpm,
    setPlaybackRate,
    toggleLoop,
    nextSection,
    prevSection,
  } = useMidiPlayer(midiUrl, sections, initialBpm, onTickUpdate, onSectionChange);

  const progressBarRef = useRef<HTMLDivElement>(null);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!progressBarRef.current || duration === 0) return;
      const rect = progressBarRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      seek(ratio * duration);
    },
    [duration, seek],
  );

  const handlePlayPause = async () => {
    if (playbackState === 'playing') {
      await pause();
    } else {
      await play();
    }
  };

  const isPlaying = playbackState === 'playing';
  const isLoading = playbackState === 'loading';

  // MIDI 없음 상태
  if (!midiUrl) {
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 md:mb-0 mb-16">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <p className="text-sm text-gray-500">
            이 곡에 연동된 MIDI 파일이 없습니다.
          </p>
          <Link
            href="/convert"
            className="flex-shrink-0 text-sm text-primary-500 hover:text-primary-600 font-medium underline"
          >
            오디오 파일로 MIDI 변환하기 →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 md:mb-0 mb-16 transition-all duration-300 ${
        isExpanded ? 'h-40' : 'h-22'
      }`}
      style={{ height: isExpanded ? 160 : 88 }}
    >
      <div className="max-w-7xl mx-auto px-4 h-full flex flex-col justify-center gap-2">
        {/* 상단: 현재 재생 섹션 + 확장 버튼 */}
        {isExpanded && (
          <div className="flex items-center justify-between pt-1">
            <PlaybackHighlight
              sections={sections}
              currentSectionIndex={currentSectionIndex}
              isPlaying={isPlaying}
            />
            <button
              onClick={() => setIsExpanded(false)}
              className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1 rounded"
              aria-label="플레이어 축소"
            >
              접기 ↓
            </button>
          </div>
        )}

        {/* 메인 컨트롤 행 */}
        <div className="flex items-center gap-3">
          {/* 재생 컨트롤 버튼 */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {/* 처음으로 */}
            <ControlButton
              onClick={() => stop()}
              aria-label="처음으로"
              title="처음으로"
            >
              <SkipBackIcon className="w-4 h-4" />
            </ControlButton>

            {/* 이전 섹션 */}
            {isExpanded && (
              <ControlButton
                onClick={() => prevSection()}
                aria-label="이전 섹션"
                title="이전 섹션"
              >
                <PrevSectionIcon className="w-4 h-4" />
              </ControlButton>
            )}

            {/* 재생/일시정지 */}
            <button
              onClick={handlePlayPause}
              disabled={isLoading}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                isPlaying
                  ? 'bg-primary-500 text-white hover:bg-primary-600'
                  : 'bg-primary-500 text-white hover:bg-primary-600'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
              aria-label={isPlaying ? '일시정지' : '재생'}
            >
              {isLoading ? (
                <LoadingSpinnerIcon className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <PauseIcon className="w-5 h-5" />
              ) : (
                <PlayIcon className="w-5 h-5" />
              )}
            </button>

            {/* 다음 섹션 */}
            {isExpanded && (
              <ControlButton
                onClick={() => nextSection()}
                aria-label="다음 섹션"
                title="다음 섹션"
              >
                <NextSectionIcon className="w-4 h-4" />
              </ControlButton>
            )}

            {/* 반복 */}
            {isExpanded && (
              <ControlButton
                onClick={() => toggleLoop()}
                aria-label={isLooping ? '반복 해제' : '반복'}
                title={isLooping ? '반복 해제' : '반복'}
                isActive={isLooping}
              >
                <LoopIcon className="w-4 h-4" />
              </ControlButton>
            )}
          </div>

          {/* 진행 바 */}
          <div className="flex-1 flex items-center gap-2 min-w-0">
            <span className="text-xs font-mono text-gray-500 flex-shrink-0 w-10 text-right">
              {formattedCurrentTime}
            </span>
            <div
              ref={progressBarRef}
              className="flex-1 h-2 bg-gray-200 rounded-full cursor-pointer relative group"
              onClick={handleProgressClick}
              role="slider"
              aria-label="재생 위치"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') seek(Math.max(0, currentTime - 5));
                if (e.key === 'ArrowRight') seek(Math.min(duration, currentTime + 5));
              }}
            >
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${progress * 100}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-2 border-blue-500 rounded-full shadow opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ left: `calc(${progress * 100}% - 6px)` }}
              />
            </div>
            <span className="text-xs font-mono text-gray-500 flex-shrink-0 w-10">
              {formattedDuration}
            </span>
          </div>

          {/* 확장 버튼 (모바일/태블릿) */}
          {!isExpanded && (
            <button
              onClick={() => setIsExpanded(true)}
              className="flex-shrink-0 text-gray-400 hover:text-gray-600 p-1"
              aria-label="플레이어 확장"
            >
              <ChevronUpIcon className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 확장 영역: BPM/속도 슬라이더 + 섹션 버튼 */}
        {isExpanded && (
          <div className="flex flex-wrap items-center gap-4 pb-2">
            {/* BPM 슬라이더 */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 whitespace-nowrap">BPM:</span>
              <input
                type="range"
                min={60}
                max={200}
                step={1}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-24 accent-primary-500"
                aria-label={`BPM: ${bpm}`}
              />
              <span className="text-xs font-mono text-gray-700 w-8">{bpm}</span>
            </div>

            {/* 속도 슬라이더 */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 whitespace-nowrap">속도:</span>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="w-24 accent-primary-500"
                aria-label={`재생 속도: ${Math.round(playbackRate * 100)}%`}
              />
              <span className="text-xs font-mono text-gray-700 w-12">
                {Math.round(playbackRate * 100)}%
              </span>
            </div>

            {/* 섹션 버튼들 */}
            <div className="flex flex-wrap gap-1">
              {sections.map((section) => (
                <button
                  key={section.index}
                  onClick={() => seekToSection(section)}
                  className={`text-xs px-2 py-1 rounded-full transition-colors ${
                    currentSectionIndex === section.index
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  aria-label={`${section.label} 섹션으로 이동`}
                  aria-current={currentSectionIndex === section.index ? 'true' : undefined}
                >
                  {section.label}
                  {currentSectionIndex === section.index && isPlaying && (
                    <span className="ml-1 inline-block w-1 h-1 bg-white rounded-full animate-pulse" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 오류 메시지 */}
        {errorMessage && (
          <p className="text-xs text-red-500 pb-1">{errorMessage}</p>
        )}
      </div>
    </div>
  );
}

// ── 컨트롤 버튼 래퍼 ────────────────────────────────────
interface ControlButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  'aria-label': string;
  title: string;
  isActive?: boolean;
}

function ControlButton({ children, onClick, 'aria-label': ariaLabel, title, isActive = false }: ControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
        isActive
          ? 'bg-primary-100 text-primary-600'
          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
      }`}
      aria-label={ariaLabel}
      title={title}
    >
      {children}
    </button>
  );
}

// ── 아이콘들 ─────────────────────────────────────────────
function PlayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
    </svg>
  );
}

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
  );
}

function SkipBackIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path d="M8.445 14.832A1 1 0 0010 14v-2.798l5.445 3.63A1 1 0 0017 14V6a1 1 0 00-1.555-.832L10 8.798V6a1 1 0 00-1.555-.832l-6 4a1 1 0 000 1.664l6 4z" />
    </svg>
  );
}

function PrevSectionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M15.707 15.707a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 010 1.414zm-6 0a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 011.414 1.414L5.414 10l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
    </svg>
  );
}

function NextSectionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M10.293 15.707a1 1 0 010-1.414L14.586 10l-4.293-4.293a1 1 0 111.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z" clipRule="evenodd" />
      <path fillRule="evenodd" d="M4.293 15.707a1 1 0 010-1.414L8.586 10 4.293 5.707a1 1 0 011.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z" clipRule="evenodd" />
    </svg>
  );
}

function LoopIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
    </svg>
  );
}

function ChevronUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
    </svg>
  );
}

function LoadingSpinnerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
