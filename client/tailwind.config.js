/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dbe7ff',
          200: '#bfd3fe',
          300: '#93b4fd',
          400: '#6090fa',
          500: '#3b6ef6',
          600: '#2553eb',
          700: '#1e40d8',
          800: '#1e3aaf',
          900: '#172554',
          950: '#0f1938',
        },
      },
      boxShadow: {
        panel: '0 10px 30px rgba(15, 23, 42, 0.08)',
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'system-ui', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
