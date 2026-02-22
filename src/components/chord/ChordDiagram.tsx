'use client';

import { useState, useMemo } from 'react';
import type { ChordFingering, Difficulty } from '@/types/database';
import type { Instrument } from '@/hooks/useSearch';
import { computeDiagramRenderData, type DiagramSize } from '@/utils/chord-renderer';
import { getChordFingering } from '@/lib/chord-db';

interface ChordDiagramProps {
  chordName: string;
  instrument: Instrument;
  difficulty?: Difficulty;
  size?: DiagramSize;
  showLabel?: boolean;
  isSubstituted?: boolean;
  originalChord?: string;
  isPlaying?: boolean;
  fingering?: ChordFingering; // 외부에서 직접 지정 시
  onClick?: () => void;
}

export default function ChordDiagram({
  chordName,
  instrument,
  difficulty: _difficulty = 'intermediate',
  size = 'md',
  showLabel = true,
  isSubstituted = false,
  originalChord,
  isPlaying = false,
  fingering: externalFingering,
  onClick,
}: ChordDiagramProps) {
  const [showPopover, setShowPopover] = useState(false);

  const fingering = useMemo(() => {
    if (externalFingering) return externalFingering;
    return getChordFingering(chordName, instrument);
  }, [chordName, instrument, externalFingering]);

  const renderData = useMemo(() => {
    if (!fingering) return null;
    return computeDiagramRenderData(fingering, size, isSubstituted);
  }, [fingering, size, isSubstituted]);

  const handleClick = () => {
    onClick?.();
    if (size !== 'lg') {
      setShowPopover(true);
    }
  };

  if (!renderData || !fingering) {
    // 미지원 코드: 텍스트만 표시
    return (
      <div
        className={`flex flex-col items-center gap-1 opacity-50 ${
          size === 'sm' ? 'w-16' : size === 'md' ? 'w-24' : 'w-36'
        }`}
      >
        {showLabel && (
          <span className="chord-name text-sm text-gray-600">{chordName}</span>
        )}
        <div
          className={`border-2 border-dashed border-gray-300 rounded flex items-center justify-center text-xs text-gray-400 ${
            size === 'sm' ? 'w-14 h-16' : size === 'md' ? 'w-20 h-24' : 'w-32 h-40'
          }`}
        >
          미지원
        </div>
        {isSubstituted && originalChord && (
          <span className="text-xs text-orange-500">원본: {originalChord}</span>
        )}
      </div>
    );
  }

  const { dims, strings, frets, fingers, openMutes, barres, hasNut, baseFretLabel, nutY, gridTop, gridBottom, gridLeft, gridRight } = renderData;

  // 손가락 색상
  const fingerFill = isSubstituted ? '#d97706' : '#c25a00';

  return (
    <div className="relative flex flex-col items-center">
      {/* 코드명 레이블 */}
      {showLabel && (
        <div className="flex items-center gap-1 mb-0.5">
          <span className="chord-name text-sm font-semibold text-gray-800">{chordName}</span>
          {isSubstituted && (
            <span className="substitute-badge text-xs">대체됨</span>
          )}
        </div>
      )}

      {/* SVG 다이어그램 */}
      <button
        type="button"
        onClick={handleClick}
        className={`chord-diagram-svg-wrapper transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-400 rounded cursor-pointer ${
          isPlaying ? 'ring-2 ring-blue-500' : ''
        }`}
        aria-label={`${chordName} 코드 다이어그램${isSubstituted ? ` (대체 코드, 원본: ${originalChord})` : ''}`}
        title={`${chordName} 코드 다이어그램`}
      >
        <svg
          className="chord-diagram-svg"
          width={dims.svgWidth}
          height={dims.svgHeight}
          viewBox={`0 0 ${dims.svgWidth} ${dims.svgHeight}`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* 너트 (1프렛부터 시작할 때) */}
          {hasNut && (
            <rect
              x={gridLeft}
              y={nutY}
              width={gridRight - gridLeft}
              height={dims.nutThickness}
              fill="#2d1a0a"
              className="nut-line"
            />
          )}

          {/* 프렛 선 */}
          {frets.map((fret, i) => (
            <line
              key={`fret-${i}`}
              x1={gridLeft}
              y1={fret.y}
              x2={gridRight}
              y2={fret.y}
              stroke="#2d1a0a"
              strokeWidth={1}
              className="fret-line"
            />
          ))}

          {/* 현 선 */}
          {strings.map((str, i) => (
            <line
              key={`string-${i}`}
              x1={str.x}
              y1={gridTop + (hasNut ? dims.nutThickness : 0)}
              x2={str.x}
              y2={gridBottom}
              stroke="#8b7355"
              strokeWidth={dims.stringThickness}
              className="string-line"
            />
          ))}

          {/* 바레 코드 */}
          {barres.map((barre, i) => (
            <rect
              key={`barre-${i}`}
              x={barre.x1}
              y={barre.y - dims.fingerRadius}
              width={barre.x2 - barre.x1}
              height={dims.fingerRadius * 2}
              rx={dims.fingerRadius}
              fill={fingerFill}
              className="barre-rect"
            />
          ))}

          {/* 손가락 포지션 */}
          {fingers.map((f, i) => (
            <g key={`finger-${i}`}>
              <circle
                cx={f.x}
                cy={f.y}
                r={dims.fingerRadius}
                fill={fingerFill}
                className="finger-circle"
              />
              <text
                x={f.x}
                y={f.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="white"
                fontSize={dims.fingerRadius * 0.9}
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                className="finger-number"
              >
                {f.finger > 0 ? f.finger : ''}
              </text>
            </g>
          ))}

          {/* 개방현 / 뮤트 표시 */}
          {openMutes.map((om, i) => {
            if (!om.isOpen && !om.isMute) return null;
            const yPos = nutY - dims.openMuteRadius - 2;
            if (om.isOpen) {
              return (
                <circle
                  key={`open-${i}`}
                  cx={om.x}
                  cy={yPos}
                  r={dims.openMuteRadius}
                  fill="white"
                  stroke="#2d1a0a"
                  strokeWidth={1.5}
                  className="open-circle"
                />
              );
            }
            // 뮤트 X
            const d = dims.openMuteRadius * 0.6;
            return (
              <g key={`mute-${i}`}>
                <line
                  x1={om.x - d}
                  y1={yPos - d}
                  x2={om.x + d}
                  y2={yPos + d}
                  stroke="#dc2626"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  className="mute-line"
                />
                <line
                  x1={om.x + d}
                  y1={yPos - d}
                  x2={om.x - d}
                  y2={yPos + d}
                  stroke="#dc2626"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  className="mute-line"
                />
              </g>
            );
          })}

          {/* 베이스 프렛 번호 */}
          {baseFretLabel && (
            <text
              x={gridRight + 4}
              y={frets[0]?.y ?? gridTop}
              fontSize={dims.labelFontSize + 1}
              fontFamily="JetBrains Mono, monospace"
              fill="#737373"
              dominantBaseline="middle"
              className="fret-label"
            >
              {baseFretLabel}
            </text>
          )}

          {/* 현 레이블 (하단) */}
          {strings.map((str, i) => (
            <text
              key={`label-${i}`}
              x={str.x}
              y={gridBottom + dims.labelFontSize + 2}
              textAnchor="middle"
              fontSize={dims.labelFontSize}
              fontFamily="JetBrains Mono, monospace"
              fill="#a3a3a3"
              className="string-label"
            >
              {str.label}
            </text>
          ))}
        </svg>
      </button>

      {/* 대체 코드 원본 표시 */}
      {isSubstituted && originalChord && (
        <span className="text-xs text-orange-500 mt-0.5">원본: {originalChord}</span>
      )}

      {/* 확대 팝오버 */}
      {showPopover && (
        <ChordPopover
          chordName={chordName}
          instrument={instrument}
          fingering={fingering}
          isSubstituted={isSubstituted}
          originalChord={originalChord}
          onClose={() => setShowPopover(false)}
        />
      )}
    </div>
  );
}

// ── 확대 팝오버 ───────────────────────────────────────────
interface ChordPopoverProps {
  chordName: string;
  instrument: Instrument;
  fingering: ChordFingering;
  isSubstituted: boolean;
  originalChord?: string;
  onClose: () => void;
}

function ChordPopover({
  chordName,
  instrument,
  fingering,
  isSubstituted,
  originalChord,
  onClose,
}: ChordPopoverProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${chordName} 코드 확대 보기`}
    >
      <div
        className="bg-white rounded-xl p-6 shadow-2xl flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <span className="chord-name text-2xl font-bold text-gray-900">{chordName}</span>
            {isSubstituted && (
              <span className="substitute-badge">대체됨</span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            aria-label="닫기"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        <ChordDiagram
          chordName={chordName}
          instrument={instrument}
          size="lg"
          showLabel={false}
          isSubstituted={isSubstituted}
          originalChord={originalChord}
          fingering={fingering}
        />

        <div className="text-sm text-gray-500 text-center">
          <span className="capitalize">{instrument === 'guitar' ? '기타' : '우쿨렐레'}</span>
          {isSubstituted && originalChord && (
            <span> · 원본: {originalChord}</span>
          )}
        </div>
      </div>
    </div>
  );
}
