import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace']
      },
      colors: {
        watcher: {
          bg: '#000000',
          surface: '#0a0a0a',
          raised: '#111111',
          border: '#333333',
          text: '#ffffff',
          muted: '#888888',
          dim: '#444444',
          critical: '#ff0000',
          high: '#ff4400',
          medium: '#ff8800',
          low: '#22c55e',
          clear: '#ffffff'
        }
      }
    }
  },
  plugins: []
}

export default config
