import type { Config } from 'tailwindcss'

// darkMode 'class' is set now so the M3 theme toggle is a drop-in; harmless until used.
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // System Japanese stack (MVP decision: 0 KB, no self-hosted fonts yet).
        jp: [
          '"Hiragino Kaku Gothic ProN"',
          '"Hiragino Sans"',
          '"Noto Sans JP"',
          '"Yu Gothic"',
          'Meiryo',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
} satisfies Config
