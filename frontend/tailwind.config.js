/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['Outfit', 'system-ui', 'sans-serif'],
        display: ['Syne', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Orange-based stone palette: dark orange → near-white
        stone: {
          50:  '#ffffff',
          100: '#fff8f0',
          200: '#ffeedc',
          300: '#ffd8b8',
          400: '#ffbc90',
          500: '#f09060',
          600: '#d86a30',
          700: '#b84a10',
          800: '#943c0c',
          900: '#722c08',
          950: '#4e1c04',
        },
        // Gold accent palette (prices, ratings, highlights) + white buttons
        amber: {
          300: '#ffe6a8',
          400: '#ffc845',
          500: '#ffffff',
          600: '#f5ece0',
          700: '#e8d8c8',
          800: '#c8a880',
          900: '#a07858',
          950: '#785838',
        },
      },
      animation: {
        'fade-in':        'fadeIn 0.5s ease-in-out',
        'slide-up':       'slideUp 0.6s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-slow':     'pulse 3s ease-in-out infinite',
        'float':          'float 6s ease-in-out infinite',
        'shimmer':        'shimmer 2.5s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { transform: 'translateY(30px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',     opacity: '1' },
        },
        slideInRight: {
          '0%':   { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-12px)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundImage: {
        'card-gradient':    'linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)',
        'hero-gradient':    'linear-gradient(160deg, #c2410c 0%, #9a3412 50%, #c2410c 100%)',
        'orange-deep':      'linear-gradient(180deg, #9a3412 0%, #4e1c04 100%)',
        'caramel-gradient': 'linear-gradient(135deg, #ffffff 0%, #fff5e8 100%)',
      },
      boxShadow: {
        'orange':      '0 4px 24px rgba(194, 65, 12, 0.4)',
        'orange-lg':   '0 8px 48px rgba(194, 65, 12, 0.55)',
        'white':       '0 4px 24px rgba(255, 255, 255, 0.18)',
        'inner-light': 'inset 0 1px 0 rgba(255, 255, 255, 0.25)',
      },
    },
  },
  plugins: [],
};
