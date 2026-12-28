import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#1d3b2e', dark: '#142a20', mid: '#2f5a47', pale: '#e8efea' },
        wood: { DEFAULT: '#a8672a', dark: '#7d4a1a', pale: '#f5ebde' },
        ink: { DEFAULT: '#1c2420', soft: '#55605a' },
        sun: '#b4521f',
        line: '#e4e8e2',
        paper: '#f3f5f1',
        alert: { DEFAULT: '#a4312a', pale: '#fbeceb' },
      },
    },
  },
  plugins: [],
};

export default config;
