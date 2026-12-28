import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#6f4320', dark: '#3a2413', mid: '#8a5526', pale: '#f3e8da' },
        wood: { DEFAULT: '#a8672a', dark: '#7d4a1a', pale: '#faefdf' },
        ink: { DEFAULT: '#1d1d1f', soft: '#626066' },
        sun: '#b4521f',
        line: '#e8e3dc',
        paper: '#ffffff',
        card: '#f8f5f1',
        alert: { DEFAULT: '#a4312a', pale: '#fbeceb' },
      },
    },
  },
  plugins: [],
};

export default config;
