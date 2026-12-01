/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lavender: {
          50: '#FAF8FE',
          100: '#F4F0FC',
          200: '#ECE5F9',
          300: '#DDD2F5',
          400: '#C7B5EE',
          500: '#A98EE5',
          600: '#8C68DA',
          700: '#7246CC',
          800: '#5C34A8',
          900: '#462684',
        },
        burgundy: {
          50: '#FDF2F4',
          100: '#FCE7EB',
          200: '#F7C5D1',
          300: '#EF96AC',
          400: '#E45E80',
          500: '#D2345D',
          600: '#B51E45',
          700: '#8E1334',
          800: '#720F2A',
          900: '#5A0D23',
          950: '#380514',
        },
        magenta: {
          50: '#FDF2F8',
          100: '#FCE7F3',
          200: '#FBCFE8',
          300: '#F9A8D4',
          400: '#F472B6',
          500: '#EC4899',
          600: '#DB2777',
          700: '#BE185D',
          800: '#9D174D',
          900: '#831843',
        },
        brand: {
          surface: '#FAF8FE',
          card: '#FFFFFF',
          burgundy: '#720F2A',
          burgundyHover: '#5A0D23',
          magenta: '#DB2777',
          magentaHover: '#BE185D',
          textPrimary: '#1E1428',
          textSecondary: '#6B5E7B',
          border: '#E8E1F5',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 10px rgba(114, 15, 42, 0.04), 0 10px 30px rgba(114, 15, 42, 0.04)',
        'elevated': '0 10px 40px -10px rgba(114, 15, 42, 0.08), 0 2px 10px rgba(114, 15, 42, 0.03)',
        'glow': '0 0 20px rgba(219, 39, 119, 0.25)',
      }
    },
  },
  plugins: [],
}
