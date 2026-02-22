'use client';

interface PronunciationToggleProps {
  value: boolean;
  onChange: (v: boolean) => void;
  size?: 'sm' | 'md';
}

export default function PronunciationToggle({
  value,
  onChange,
  size = 'md',
}: PronunciationToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`flex items-center gap-2 rounded-lg border transition-all font-medium ${
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      } ${
        value
          ? 'border-primary-300 bg-primary-50 text-primary-600'
          : 'border-gray-200 bg-gray-50 text-gray-500 hover:text-gray-700'
      }`}
      aria-pressed={value}
      aria-label={value ? '한국어 발음 표시 끄기' : '한국어 발음 표시 켜기'}
    >
      <span className="text-base" role="img" aria-hidden="true">
        {value ? '가' : '가'}
      </span>
      <span>한국어 발음</span>
      {/* 토글 시각화 */}
      <span
        className={`inline-block w-7 h-4 rounded-full transition-colors relative ${
          value ? 'bg-primary-500' : 'bg-gray-300'
        }`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${
            value ? 'translate-x-3.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}
