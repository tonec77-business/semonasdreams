import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FDF8E8',
          100: '#FAF0C8',
          200: '#F5E08E',
          300: '#E8CC5A',
          400: '#D4AF37',
          500: '#C5A028',
          600: '#A8871E',
          700: '#8B6F18',
          800: '#6E5812',
          900: '#51410E',
        },
        platinum: {
          50: '#F8F8F7',
          100: '#F0EFEE',
          200: '#E5E4E2',
          300: '#D1D0CE',
          400: '#B8B7B5',
          500: '#9E9D9B',
          600: '#7A7977',
          700: '#5C5B5A',
          800: '#3E3D3C',
          900: '#1F1F1E',
        },
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
  safelist: [
    'text-gold-400', 'text-green-400', 'text-yellow-400',
    'bg-gold-500/10', 'bg-green-500/10', 'bg-yellow-500/10',
    'text-gold-500', 'text-platinum-400',
  ],
};
export default config;
