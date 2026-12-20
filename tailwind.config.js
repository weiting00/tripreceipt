/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563eb',
          foreground: '#ffffff',
        },
        success: {
          DEFAULT: '#16a34a',
          soft: '#f0fdf4',
        },
        warn: {
          DEFAULT: '#d97706',
          soft: '#fffbeb',
        },
        danger: {
          DEFAULT: '#dc2626',
          soft: '#fef2f2',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
