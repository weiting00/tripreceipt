/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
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
        'border-strong': 'var(--border-strong)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        // design.md: 千梅記帳（Senbai Ledger）品牌四色
        sensaicha: 'var(--sensaicha)',
        umenezu: 'var(--umenezu)',
        mushikuriiro: 'var(--mushikuriiro)',
        'mushikuriiro-container': 'var(--mushikuriiro-container)',
        sorairo: 'var(--sorairo)',
        // design.md: 主／輔色系與容器色
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--on-primary)',
          container: 'var(--primary-container)',
          'container-foreground': 'var(--on-primary-container)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--on-secondary)',
          container: 'var(--secondary-container)',
          'container-foreground': 'var(--on-secondary-container)',
        },
        tertiary: {
          DEFAULT: 'var(--tertiary)',
          foreground: 'var(--on-tertiary)',
          container: 'var(--tertiary-container)',
          'container-foreground': 'var(--on-tertiary-container)',
        },
        // design.md: 表面層級與文字色
        surface: {
          DEFAULT: 'var(--surface)',
          foreground: 'var(--on-surface)',
          dim: 'var(--surface-dim)',
          bright: 'var(--surface-bright)',
          variant: 'var(--surface-variant)',
          'variant-foreground': 'var(--on-surface-variant)',
          'container-lowest': 'var(--surface-container-lowest)',
          'container-low': 'var(--surface-container-low)',
          container: 'var(--surface-container)',
          'container-high': 'var(--surface-container-high)',
          'container-highest': 'var(--surface-container-highest)',
        },
        'on-background': 'var(--on-background)',
        outline: 'var(--outline)',
        'outline-variant': 'var(--outline-variant)',
        inverse: {
          surface: 'var(--inverse-surface)',
          'on-surface': 'var(--inverse-on-surface)',
          primary: 'var(--inverse-primary)',
        },
        shadow: 'var(--shadow)',
        scrim: 'var(--scrim)',
        // design.md: 系統狀態色（含既有 semantic 別名）
        success: {
          DEFAULT: 'var(--success)',
          foreground: 'var(--on-success)',
          soft: 'var(--success-container)',
          container: 'var(--success-container)',
          'container-foreground': 'var(--on-success-container)',
        },
        warn: {
          DEFAULT: 'var(--warning)',
          soft: 'var(--warning-container)',
        },
        danger: {
          DEFAULT: 'var(--error)',
          soft: 'var(--error-container)',
        },
        error: {
          DEFAULT: 'var(--error)',
          foreground: 'var(--on-error)',
          container: 'var(--error-container)',
          'container-foreground': 'var(--on-error-container)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          foreground: 'var(--on-warning)',
          container: 'var(--warning-container)',
          'container-foreground': 'var(--on-warning-container)',
        },
        // warm neutral scale（對應 design.md primitives，保留既有 class 相容性）
        // slate-400/500 在 #FAFAFA 上對比為 5.58:1 / 7.49:1（WCAG AA ≥ 4.5:1）
        slate: {
          50: 'var(--primitives-grey-3)',
          100: 'var(--primitives-grey-4)',
          200: 'var(--primitives-grey-5)',
          300: 'var(--primitives-grey-6)',
          400: 'var(--primitives-black-8)',
          500: 'var(--primitives-black-9)',
          600: 'var(--primitives-deep-slate-olive-5)',
          700: 'var(--primitives-black-11)',
          800: 'var(--primitives-black-12)',
          900: 'var(--primitives-black-13)',
          950: 'var(--primitives-deep-slate-olive-10)',
        },
        // design.md: 完整基礎色階（Primitives）
        primitives: {
          'deep-slate-olive': Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((n) => [n, `var(--primitives-deep-slate-olive-${n})`])),
          'light-brown-drab': Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((n) => [n, `var(--primitives-light-brown-drab-${n})`])),
          'sulphur-yellow': Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((n) => [n, `var(--primitives-sulphur-yellow-${n})`])),
          'salvia-blue': Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((n) => [n, `var(--primitives-salvia-blue-${n})`])),
          black: Object.fromEntries([1,2,3,4,5,6,7,8,9,10,11,12,13].map((n) => [n, `var(--primitives-black-${n})`])),
          grey: Object.fromEntries([1,2,3,4,5,6,7,8,9,10,11,12,13].map((n) => [n, `var(--primitives-grey-${n})`])),
          white: Object.fromEntries([100,200,300,400,500,600,700,800,900,1000].map((n) => [n, `var(--primitives-white-${n})`])),
          green: Object.fromEntries([100,200,300,400,500,600,700,800,900,1000].map((n) => [n, `var(--primitives-green-${n})`])),
          red: Object.fromEntries([100,200,300,400,500,600,700,800,900,1000].map((n) => [n, `var(--primitives-red-${n})`])),
          amber: Object.fromEntries([100,200,300,400,500,600,700,800,900,1000].map((n) => [n, `var(--primitives-amber-${n})`])),
        },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Gelasio"', '"Noto Sans TC"', 'serif'],
        mono: ['"Spline Sans Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      // design.md: Typography scale
      fontSize: {
        'display-lg': ['40px', { lineHeight: '48px', letterSpacing: '-0.5px' }],
        'display-lg-mobile': ['30px', { lineHeight: '38px', letterSpacing: '-0.25px' }],
        'headline-lg': ['28px', { lineHeight: '36px', letterSpacing: '-0.25px' }],
        'headline-lg-mobile': ['24px', { lineHeight: '32px', letterSpacing: '-0.2px' }],
        'headline-md': ['20px', { lineHeight: '28px', letterSpacing: '0px' }],
        'title-lg': ['18px', { lineHeight: '26px', letterSpacing: '0px' }],
        'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0px' }],
        'body-lg': ['16px', { lineHeight: '26px', letterSpacing: '0px' }],
        'body-md': ['14px', { lineHeight: '22px', letterSpacing: '0px' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0px' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.2px' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.2px' }],
        'mono-lg': ['24px', { lineHeight: '30px', letterSpacing: '-0.5px' }],
        'mono-md': ['14px', { lineHeight: '20px', letterSpacing: '0px' }],
      },
      // design.md: Shapes
      borderRadius: {
        sm: '6px',
        DEFAULT: '10px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        '2xl': '24px',
        full: '9999px',
      },
      // design.md: Motion & Micro-interaction
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '240ms',
        'surface-exit': '160ms',
      },
      transitionTimingFunction: {
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)',
      },
      borderColor: {
        DEFAULT: 'var(--border)',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(18, 18, 18, 0.04), 0 4px 12px rgba(18, 18, 18, 0.03)',
      },
    },
  },
  plugins: [],
}
