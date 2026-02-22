'use client';

import type { Difficulty } from '@/types/database';

interface DifficultySelectorProps {
  value: Difficulty;
  onChange: (v: Difficulty) => void;
  size?: 'sm' | 'md';
}

const DIFFICULTIES: { value: Difficulty; label: string; desc: string }[] = [
  { value: 'beginner', label: '초급', desc: '바레코드 → 개방현 대체' },
  { value: 'intermediate', label: '중급', desc: '확장코드 → 기본형 대체' },
  { value: 'advanced', label: '고급', desc: '원본 코드 유지' },
];

const COLOR_MAP: Record<Difficulty, { active: string; hover: string; text: string }> = {
  beginner: {
    active: 'bg-green-500 text-white',
    hover: 'hover:bg-green-50 hover:text-green-600',
    text: 'text-green-600',
  },
  intermediate: {
    active: 'bg-yellow-500 text-white',
    hover: 'hover:bg-yellow-50 hover:text-yellow-600',
    text: 'text-yellow-600',
  },
  advanced: {
    active: 'bg-red-500 text-white',
    hover: 'hover:bg-red-50 hover:text-red-600',
    text: 'text-red-600',
  },
};

export default function DifficultySelector({
  value,
  onChange,
  size = 'md',
}: DifficultySelectorProps) {
  return (
    <div
      className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5"
      role="group"
      aria-label="난이도 선택"
    >
      {DIFFICULTIES.map((d) => {
        const isSelected = value === d.value;
        const colors = COLOR_MAP[d.value];

        return (
          <button
            key={d.value}
            type="button"
            onClick={() => onChange(d.value)}
            className={`rounded-md font-medium transition-all ${
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
            } ${
              isSelected
                ? `${colors.active} shadow-sm`
                : `text-gray-500 ${colors.hover}`
            }`}
            aria-pressed={isSelected}
            title={d.desc}
            aria-label={`${d.label} 난이도 선택 - ${d.desc}`}
          >
            {d.label}
          </button>
        );
      })}
    </div>
  );
}
