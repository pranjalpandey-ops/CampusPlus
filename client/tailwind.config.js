/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#04050c",
        primary: {
          DEFAULT: "#ffffff",
          dark: "#04050c",
          light: "#2f2f33",
        },
        brand: {
          50: "#EEF2FF",
          100: "#E0E7FF",
          200: "#C7D2FE",
          300: "#A5B4FC",
          400: "#818CF8",
          500: "#6366F1",
          600: "#4F46E5",
          700: "#4338CA",
          800: "#3730A3",
          900: "#312E81",
        },
        accent: {
          cyan: "#22D3EE",
          violet: "#8B5CF6",
          magenta: "#E879F9",
          emerald: "#10B981",
          amber: "#F59E0B",
          rose: "#F43F5E",
        },
      },
      fontFamily: {
        sans: ['Onest', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        '18': '18px',
        '20': '20px',
        '24': '24px',
        '28': '28px',
        '32': '32px',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(4, 5, 12, 0.08)',
        'premium': '0 10px 30px -4px rgba(4, 5, 12, 0.35)',
        'glow': '0 0 28px -6px rgba(99, 102, 241, 0.35)',
      },
    },
  },
  plugins: [],
}
