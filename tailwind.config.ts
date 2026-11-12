import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#5147D9',
          hover: '#3F36B8',
        },
        teal: '#087F78',
        coral: '#D96C5F',
        sun: '#F4C95D',
        lavender: '#EAE7FF',
        sky: '#DFF3FF',
        ink: '#23243A',
        'ink-soft': '#41445B',
        muted: '#62677B',
        surface: '#FFFFFF',
        background: '#F7F8FC',
        border: '#E4E6EF',
        'surface-subtle': '#F0F1F8',
      },
      fontFamily: {
        manrope: ['Manrope', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
