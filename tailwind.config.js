/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        // design.md: 千梅記帳（Senbai Ledger）語意色
        primary: {
          DEFAULT: 'var(--primary)', // sensaicha
          foreground: 'var(--primary-foreground)',
        },
        success: {
          DEFAULT: 'var(--success)',
          soft: 'var(--success-soft)',
        },
        warn: {
          DEFAULT: 'var(--warn)',
          soft: 'var(--warn-soft)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          soft: 'var(--danger-soft)',
        },
        // design.md core accents
        sensaicha: '#21261E',
        umenezu: '#9B7F86',
        mushikuriiro: '#EBE6B8',
        // warm neutral scale (mapped to slate for existing class compatibility)
        // 400/500 在 #F5F4EC 上對比分別為 5.00:1 / 6.55:1（WCAG AA ≥ 4.5:1）
        slate: {
          50: '#FAFAF2',
          100: '#F5F4EC',
          200: '#E9E8E1',
          300: '#DBDAD3',
          400: '#666A63',
          500: '#555852',
          600: '#454842',
          700: '#30312C',
          800: '#242620',
          900: '#1B1C17',
          950: '#12140F',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Gelasio"', '"Noto Sans TC"', 'serif'],
        mono: ['"Spline Sans Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderColor: {
        DEFAULT: 'var(--border)',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(33, 38, 30, 0.04), 0 4px 12px rgba(33, 38, 30, 0.03)',
      },
    },
  },
  plugins: [],
}
