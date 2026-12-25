/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: {
        // Phones in landscape: wide but very short. Used to compact menus and overlays.
        short: { raw: '(max-height: 500px)' },
      },
      colors: {
        void: '#05060d',
        panel: 'rgba(8, 12, 24, 0.82)',
        neon: { cyan: '#22e4ff', magenta: '#ff2bd6', amber: '#ffb020', green: '#3dff9a', red: '#ff3b5c' },
      },
      fontFamily: {
        display: ['Orbitron', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        neon: '0 0 12px rgba(34,228,255,0.45), inset 0 0 12px rgba(34,228,255,0.12)',
        magenta: '0 0 12px rgba(255,43,214,0.45)',
      },
    },
  },
  plugins: [],
}
