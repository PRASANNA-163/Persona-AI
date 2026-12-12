/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // palette sampled from the calm cloud-sea reference photo
      colors: { ink: '#22394a', canvas: '#e6eff5', brand: { DEFAULT: '#3f7ba6', soft: '#e1edf7' }, peach: '#e8a58c', sky: '#94b8ca' },
      fontFamily: { display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'], sans: ['Figtree', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
