import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/{**,.client,.server}/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        lime: {
          acid: "#D2FF00",
          glow: "#C8FF00",
        },
        graphite: {
          950: "#111112",
          900: "#1A1A1A",
          800: "#282C20",
          700: "#34382B",
        },
        canvas: {
          offwhite: "#F4F4ED",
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

