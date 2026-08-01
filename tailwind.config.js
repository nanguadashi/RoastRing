/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        wechat: {
          green: '#07c160',
          bg: '#f7f7f7',
          text: '#191919',
          subtext: '#888888',
          divider: '#e5e5e5',
          link: '#576b95'
        }
      }
    },
  },
  plugins: [],
}
