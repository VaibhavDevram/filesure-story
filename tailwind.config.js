/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          950: '#0B1220',
          900: '#0F172A',
          700: '#334155',
          500: '#64748B',
          300: '#CBD5E1',
          100: '#F1F5F9',
          50: '#F8FAFC',
        },
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          600: '#1D4ED8',
          700: '#1E40AF',
          900: '#1E3A8A',
        },
        emerald: {
          600: '#059669',
          50: '#ECFDF5',
        },
        amber: {
          600: '#D97706',
          50: '#FFFBEB',
        },
        rose: {
          600: '#DC2626',
          50: '#FEF2F2',
        },
      },
    },
  },
  plugins: [],
};
