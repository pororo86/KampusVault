/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        bg: 'var(--bg)',
        card: 'var(--card)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        mute: 'var(--mute)',
        soft: 'var(--soft)',
      },
    },
  },
  plugins: [],
};
