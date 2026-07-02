/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Palette militaire moderne
        sand: {
          50: '#faf7f0',
          100: '#f2ead6',
          200: '#e4d4ab',
          300: '#d4ba79',
        },
        olive: {
          50: '#f4f6ee',
          100: '#e3e8d2',
          200: '#c7d0a6',
          300: '#a6b475',
          400: '#879a4f',
          500: '#697d3b',
          600: '#52642d',
          700: '#404e26',
          800: '#353f22',
          900: '#2f3720',
          950: '#171c0f',
        },
        khaki: {
          400: '#bfa76a',
          500: '#a98f4f',
        },
        ink: {
          800: '#161b16',
          900: '#0f1411',
          950: '#0a0d0a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.06), 0 8px 24px -8px rgba(0,0,0,0.25)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pop': {
          '0%': { transform: 'scale(0.96)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out',
        'pop': 'pop 0.15s ease-out',
      },
    },
  },
  plugins: [],
};
