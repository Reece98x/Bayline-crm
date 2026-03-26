export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#1e3a8a',
        },
        bayline: {
          dark: '#1a2332',
          navy: '#1e3a5f',
          blue: '#2563eb',
          accent: '#f59e0b',
        }
      }
    }
  },
  plugins: []
}
