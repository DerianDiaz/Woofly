/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        marino: '#14213D',
        teal: {
          woofly: '#0F9D8A',
        },
        ambar: '#F2A93B',
        coral: '#E4694F',
      },
    },
  },
  plugins: [],
};
