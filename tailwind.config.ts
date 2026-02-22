import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#c25a00',
          50: '#fdf5ec',
          100: '#faebd6',
          200: '#f5c89a',
          300: '#f0a060',
          400: '#e87a2d',
          500: '#c25a00',
          600: '#8b3d00',
          700: '#6b2d00',
          800: '#3d1a00',
          900: '#1a0a00',
        },
        accent: {
          DEFAULT: '#1a3a5c',
          100: '#dbeafe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#2563eb',
          600: '#1a3a5c',
        },
        chord: {
          fret: '#2d1a0a',
          string: '#8b7355',
          finger: '#c25a00',
          open: '#ffffff',
          mute: '#dc2626',
          barre: '#c25a00',
          sub: '#d97706',
        },
      },
      fontFamily: {
        sans: ['Noto Sans KR', 'Noto Sans JP', 'system-ui', 'sans-serif'],
        serif: ['Noto Serif KR', 'Noto Serif JP', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      spacing: {
        '14': '3.5rem',   // 56px - 모바일 탭 바 미니 플레이어
        '18': '4.5rem',   // 72px
        '22': '5.5rem',   // 88px - MIDI 플레이어 높이
      },
      height: {
        '14': '3.5rem',
        '18': '4.5rem',
        '22': '5.5rem',
      },
      minHeight: {
        '14': '3.5rem',
        '22': '5.5rem',
      },
      screens: {
        xs: '480px',
      },
      animation: {
        'fade-in': 'fadeIn 200ms ease-in',
        'slide-up': 'slideUp 300ms ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(-4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
      },
      boxShadow: {
        'chord': '0 2px 8px rgba(194, 90, 0, 0.15)',
      },
    },
  },
  plugins: [],
};

export default config;
