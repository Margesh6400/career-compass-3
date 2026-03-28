/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        'hero': ['4.5rem', { lineHeight: '1.1', letterSpacing: '-0.03em', fontWeight: '700' }],
        'hero-mobile': ['2.5rem', { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '700' }],
        'section': ['2rem', { lineHeight: '1.25', letterSpacing: '-0.02em', fontWeight: '600' }],
        'section-mobile': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
        'card-title': ['1.125rem', { lineHeight: '1.4', fontWeight: '600' }],
        'body': ['0.9375rem', { lineHeight: '1.7', fontWeight: '400' }],
        'small': ['0.8125rem', { lineHeight: '1.5', fontWeight: '400' }],
        'badge': ['0.6875rem', { lineHeight: '1', fontWeight: '500', letterSpacing: '0.04em' }],
      },
      colors: {
        primary: 'var(--brand-500)',
        accent: '#00B894',
        dark: '#2D3436',
        brand: {
          50: '#F0EDFF',
          100: '#D9D4FE',
          200: '#B3A9FD',
          300: 'var(--brand-300)',
          400: '#7C6CF7',
          500: 'var(--brand-500)',
          600: 'var(--brand-600)',
          700: '#4835B3',
          800: '#362691',
          900: '#24176F',
        },
        surface: {
          primary: 'var(--surface-primary)',
          secondary: 'var(--surface-secondary)',
          dark: 'rgba(15,15,20,0.8)',
          'dark-secondary': 'rgba(15,15,20,0.5)',
        },
      },
      backdropBlur: {
        glass: '20px',
        'glass-heavy': '40px',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(108,92,231,0.08), 0 1px 2px rgba(0,0,0,0.04)',
        'glass-hover': '0 16px 48px rgba(108,92,231,0.14), 0 2px 4px rgba(0,0,0,0.06)',
        glow: '0 0 60px rgba(108,92,231,0.15)',
        'glow-accent': '0 0 60px rgba(0,184,148,0.15)',
      },
    },
  },
  plugins: [],
}
