import type { Config } from "tailwindcss"

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        slate: {
          950: "#020617",
        },
      },
      fontFamily: {
        mono: ["'SF Mono'", "'Fira Code'", "monospace"],
      },
    },
  },
  plugins: [],
}

export default config
