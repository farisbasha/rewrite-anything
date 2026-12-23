// Tailwind CSS 3.4 for the port. react-scripts 5 adds Tailwind to PostCSS only when this exact file exists (build.01).
// Colours are the theme objects of src/styles/theme/themes.ts, one CSS variable per key (theme.01), set in src/styles/index.css.
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx,svg}', './public/index.html'], // build.02: the SVGs carry class="icon"
  darkMode: 'selector', // theme.03: the `dark` class on <html>, set by src/styles/theme/ThemeProvider.tsx
  corePlugins: { preflight: false }, // cascade.01: the original's reset is sanitize.css
  theme: {
    extend: {
      colors: {
        primary: 'var(--primary)',
        text: 'var(--text)',
        'text-secondary': 'var(--text-secondary)',
        background: 'var(--background)',
        'background-variant': 'var(--background-variant)',
        border: 'var(--border)',
        'border-light': 'var(--border-light)',
      },
      // theme.07: the two keyframes of LoadingIndicator; speed = 1.5 s, rotate takes speed * 1.75
      keyframes: {
        'rb-rotate': { '100%': { transform: 'rotate(360deg)' } },
        'rb-dash': {
          '0%': { 'stroke-dasharray': '0, 150', 'stroke-dashoffset': '0' },
          '50%': { 'stroke-dasharray': '100, 150', 'stroke-dashoffset': '-24' },
          '100%': { 'stroke-dasharray': '0, 150', 'stroke-dashoffset': '-124' },
        },
      },
      animation: {
        'rb-rotate': 'rb-rotate 2.625s linear infinite',
        'rb-dash': 'rb-dash 1.5s ease-in-out infinite',
      },
    },
    // theme.08: the original's media helper (src/styles/media.ts); no component uses it, kept so a new one gets the same steps
    screens: { small: '600px', medium: '1024px', large: '1440px', xlarge: '1920px' },
  },
  plugins: [],
};
