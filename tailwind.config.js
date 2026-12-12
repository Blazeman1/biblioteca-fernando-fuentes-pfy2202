/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta de Lecturas para Todos: verde biblioteca (marca), ámbar de
        // lámpara de lectura (acento) y tonos papel (fondo).
        marca: {
          50: '#eef7f4',
          100: '#d5ece4',
          200: '#a9d8c9',
          500: '#2f7d68',
          600: '#24654f',
          700: '#1b5040',
          800: '#143c31',
          900: '#0d2921',
        },
        acento: { 50: '#fff6e8', 100: '#ffe7c2', 400: '#f3a43b', 500: '#c96d0c', 600: '#a8590a', 700: '#83450a' },
        fondo: { 50: '#faf7f2', 100: '#f3eee5', 200: '#e7dfd1', 300: '#d3c8b4' },
      },
      fontFamily: {
        // Títulos con serif de libro, disponibles en Windows, macOS y Android sin descargar fuentes.
        display: ['"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', '"Book Antiqua"', 'Georgia', 'serif'],
        sans: ['system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
