'use client';

import type { Instrument } from '@/hooks/useSearch';

interface InstrumentToggleProps {
  value: Instrument;
  onChange: (v: Instrument) => void;
  size?: 'sm' | 'md';
}

export default function InstrumentToggle({ value, onChange, size = 'md' }: InstrumentToggleProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' && value === 'ukulele') {
      onChange('guitar');
    } else if (e.key === 'ArrowRight' && value === 'guitar') {
      onChange('ukulele');
    }
  };

  return (
    <div
      className={`inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 ${size === 'sm' ? 'text-sm' : ''}`}
      role="group"
      aria-label="악기 선택"
      onKeyDown={handleKeyDown}
    >
      <InstrumentButton
        instrument="guitar"
        isSelected={value === 'guitar'}
        onClick={() => onChange('guitar')}
        size={size}
      />
      <InstrumentButton
        instrument="ukulele"
        isSelected={value === 'ukulele'}
        onClick={() => onChange('ukulele')}
        size={size}
      />
    </div>
  );
}

interface InstrumentButtonProps {
  instrument: Instrument;
  isSelected: boolean;
  onClick: () => void;
  size: 'sm' | 'md';
}

function InstrumentButton({ instrument, isSelected, onClick, size }: InstrumentButtonProps) {
  const label = instrument === 'guitar' ? '기타' : '우쿨렐레';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-md font-medium transition-all ${
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      } ${
        isSelected
          ? 'bg-white text-primary-600 shadow-sm'
          : 'text-gray-500 hover:text-gray-700'
      }`}
      aria-pressed={isSelected}
      aria-label={`${label} 선택`}
    >
      {instrument === 'guitar' ? (
        <GuitarIcon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      ) : (
        <UkuleleIcon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      )}
      {label}
    </button>
  );
}

function GuitarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor">
      <path d="M10.5 2c1 0 3 1 3.5 3 .5 2-.5 3.5-2 4.5l-.5.5 1.5 4.5c.25.5-.25 1-.75.75L10.5 14c-.5-.25-.5-1 0-1.5l.5-1-3.5-3.5C7 8.5 6 8.5 5 8c-1.5-1-2-3-1.5-4.5C4 2 5.5 1 7 1.5 8.5 2 8 4 7.5 5c-.5 1 0 2 1 2s1.5-1 1-2C9 4 9.5 2 10.5 2z" />
      <circle cx="5.5" cy="5.5" r="1.2" fill="white" />
    </svg>
  );
}

function UkuleleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor">
      <ellipse cx="8" cy="10" rx="4.5" ry="5" />
      <line x1="8" y1="1" x2="8" y2="5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="6.5" y="1" width="3" height="1.5" rx="0.5" />
      <circle cx="8" cy="10" r="1.5" fill="white" />
    </svg>
  );
}
