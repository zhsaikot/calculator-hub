/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        zinc: {
          950: '#09090b',
          900: '#121215',
          850: '#18181b',
          800: '#27272a',
          700: '#3f3f46',
        },
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        }
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      animation: {
        'fade-up': 'fadeUp 0.25s ease-out forwards',
        'float-3d': 'float3d 4.5s ease-in-out infinite',
        'sheen': 'sheenSweep 3.2s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float3d: {
          '0%, 100%': { transform: 'translateY(0px) rotateY(-8deg) rotateX(4deg)' },
          '50%': { transform: 'translateY(-4px) rotateY(8deg) rotateX(-2deg)' },
        },
        sheenSweep: {
          '0%': { transform: 'translateX(-140%) skewX(-20deg)' },
          '45%, 100%': { transform: 'translateX(240%) skewX(-20deg)' },
        },
      }
    },
  },
  plugins: [],
}
