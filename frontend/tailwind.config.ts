import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/{**,.client,.server}/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        lime: {
          acid: "var(--corsa-accent)",
          glow: "var(--corsa-secondary)",
        },
        team: {
          accent: "var(--corsa-accent)",
          text: "var(--corsa-accent-text)",
          soft: "var(--corsa-accent-soft)",
          surface: "var(--corsa-surface-tint)",
          border: "var(--corsa-border-tint)",
          secondary: "var(--corsa-secondary)",
        },
        graphite: {
          950: "var(--corsa-bg)",
          900: "var(--corsa-bg-elevated)",
          800: "var(--corsa-bg-panel)",
          700: "var(--corsa-border-subtle)",
        },
        canvas: {
          offwhite: "var(--corsa-canvas-bg)",
          silver: "#B4B8A5",
          slate: "#535450",
        },
      },
      fontFamily: {
        display: ["'Syne'", "'Arial Narrow'", "sans-serif"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
