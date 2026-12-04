/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        tactical: {
          950: '#090c10',
          900: '#0e1218',
          850: '#121820',
          800: '#171f29',
          700: '#26313d',
          600: '#3b4958',
          500: '#647382',
          400: '#8b9aaa',
          300: '#b8c5d1',
          200: '#d6e0e8',
          accent: '#d9ff43',
        },
        rank: {
          bronze: '#a66a42',
          silver: '#c4ccd4',
          gold: '#f0c84b',
          platinum: '#54d4e8',
          diamond: '#b18bff',
          champion: '#f04b56',
        },
      },
      fontFamily: {
        display: ['Rajdhani', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      backgroundImage: {
        'cross-grid':
          'linear-gradient(rgba(138, 155, 170, .045) 1px, transparent 1px), linear-gradient(90deg, rgba(138, 155, 170, .045) 1px, transparent 1px)',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-5px)' },
          '40%, 80%': { transform: 'translateX(5px)' },
        },
        flash: {
          '0%, 100%': { borderColor: '#f04b56' },
          '50%': { borderColor: '#ff9b9f' },
        },
      },
      animation: {
        shake: 'shake 320ms ease-in-out',
        flash: 'flash 320ms ease-in-out',
      },
    },
  },
  plugins: [],
}
