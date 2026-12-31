/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Every colour is a CSS variable (see index.css), so it follows the theme.
      colors: {
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        card: 'rgb(var(--color-card) / <alpha-value>)',
        border: 'rgb(var(--color-border) / <alpha-value>)',
        accent: 'rgb(var(--color-accent) / <alpha-value>)',
        tint: 'rgb(var(--color-tint) / <alpha-value>)',
        btn: 'rgb(var(--color-btn) / <alpha-value>)',
        hero: 'rgb(var(--color-hero) / <alpha-value>)',
        'hero-tile': 'rgb(var(--color-hero-tile) / <alpha-value>)',
        nav: 'rgb(var(--color-nav) / <alpha-value>)',
        bar: 'rgb(var(--color-bar) / <alpha-value>)',
        track: 'rgb(var(--color-track) / <alpha-value>)',
        'income-tint': 'rgb(var(--color-income-tint) / <alpha-value>)',
        'income-bar': 'rgb(var(--color-income-bar) / <alpha-value>)',
        'expense-tint': 'rgb(var(--color-expense-tint) / <alpha-value>)',
        // The same red as the text, for bars that went over.
        'expense-bar': 'rgb(var(--color-expense-text) / <alpha-value>)',
        'warn-tint': 'rgb(var(--color-warn-tint) / <alpha-value>)',
        'warn-line': 'rgb(var(--color-warn-line) / <alpha-value>)',
        'warn-bar': 'rgb(var(--color-warn-bar) / <alpha-value>)',
        ground: 'rgb(var(--color-ground) / <alpha-value>)',
        segment: 'rgb(var(--color-segment) / <alpha-value>)',
        edge: 'rgb(var(--color-edge) / <alpha-value>)',
        danger: '#c42626',
        textprimary: 'rgb(var(--color-text-primary) / <alpha-value>)',
        textsecondary: 'rgb(var(--color-text-secondary) / <alpha-value>)',
      },
      // Text needs more contrast than fills, so text-* uses its own shade.
      textColor: {
        accent: 'rgb(var(--color-accent-text) / <alpha-value>)',
        income: 'rgb(var(--color-income-text) / <alpha-value>)',
        expense: 'rgb(var(--color-expense-text) / <alpha-value>)',
        warn: 'rgb(var(--color-warn-text) / <alpha-value>)',
      },
      boxShadow: {
        panel: 'var(--shadow-panel)',
      },
      fontFamily: {
        sans: ['Anek Bangla', 'Noto Sans Bengali', 'sans-serif'],
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'toast-in': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'confetti-fall': {
          '0%': { transform: 'translateY(0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(110vh) rotate(360deg)', opacity: '0.2' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.7s ease-out forwards',
        'toast-in': 'toast-in 0.25s ease-out forwards',
        'slide-up': 'toast-in 0.25s ease-out forwards',
        'confetti-fall': 'confetti-fall 1.6s linear forwards',
      },
    },
  },
  plugins: [
    // light:* applies only in the light theme, for the few places a token can't cover.
    ({ addVariant }) => addVariant('light', ":root[data-theme='light'] &"),
  ],
}
