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
        accent: '#8b5cf6',
      },
    },
  },
  plugins: [],
  safelist: [
    'text-purple-400', 'text-green-400', 'text-yellow-400',
    'bg-purple-500/10', 'bg-green-500/10', 'bg-yellow-500/10',
  ],
};
export default config;
