/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        ethiopic: ['Chiret', 'Noto Sans Ethiopic', 'Inter', 'sans-serif'],
      },
      colors: {
        hospital: {
          green: '#0D7C3D',
          dark: '#1a1a2e',
          gold: '#D4A843',
          cream: '#FFF8E7',
          light: '#E8F5E9',
        }
      },
      screens: {
        'print': {'raw': 'print'},
      }
    },
  },
  plugins: [],
}
