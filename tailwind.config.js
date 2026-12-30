/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50:'#EFF8FD',100:'#DDF1FA',200:'#BCE3F5',300:'#8ACDEF',400:'#4FB1E3',500:'#2396D4',600:'#1278B3',700:'#0F5F8F',800:'#0E4E73',900:'#0C3B57' },
        accent: { 50:'#FFF6EB',100:'#FEE9C8',200:'#FDD48F',300:'#FBBF5C',400:'#F9A83A',500:'#F58A1F',600:'#D96D0E',700:'#B45309' },
        navy: '#0F2A44',
        mist: '#F5F7FA'
      },
      fontFamily: { sans: ['Inter','system-ui','Segoe UI','Roboto','sans-serif'] },
      boxShadow: { card: '0 1px 3px rgba(15,42,68,.07), 0 8px 24px rgba(15,42,68,.06)', lift: '0 12px 32px rgba(15,42,68,.14)' }
    }
  },
  plugins: []
};
