/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#0a0a0f',
          surface: '#111120',
          'surface-2': '#1a1a2e',
          'surface-3': '#252540',
          border: '#2a2a4a',
          cyan: '#00ffcc',
          magenta: '#ff00aa',
          violet: '#7f00ff',
          'cyan-dim': '#00ccaa',
          'magenta-dim': '#cc0088',
          'violet-dim': '#6600cc',
          text: '#e0e0f0',
          'text-dim': '#8888aa',
          warning: '#ffaa00',
          danger: '#ff3344',
          success: '#00ff88',
        },
      },
      fontFamily: {
        mono: ['"Share Tech Mono"', 'monospace'],
        display: ['"Rajdhani"', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'glitch': 'glitch 3s infinite',
        'scan': 'scan 4s linear infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'morph': 'morph 0.5s ease-in-out',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(0, 255, 204, 0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(0, 255, 204, 0.6)' },
        },
        glitch: {
          '0%, 90%, 100%': { transform: 'translate(0)', opacity: '1' },
          '92%': { transform: 'translate(-2px, 1px)', opacity: '0.8' },
          '94%': { transform: 'translate(2px, -1px)', opacity: '0.9' },
          '96%': { transform: 'translate(-1px, 2px)', opacity: '0.7' },
          '98%': { transform: 'translate(1px, -2px)', opacity: '0.85' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        morph: {
          '0%': { opacity: '0.5', transform: 'scale(0.98)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
