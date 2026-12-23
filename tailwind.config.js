const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./pages/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Values come from Admin > Site settings > Theme (see lib/settings.js).
      colors: {
        cream: c('cream'), ink: c('ink'), flame: c('flame'), ember: c('ember'),
        crimson: c('crimson'), maroon: c('maroon'), spark: c('spark'),
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Impact', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
