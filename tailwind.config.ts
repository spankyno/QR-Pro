import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      colors: {
        accent: {
          DEFAULT: "#6d5cff",
          hover: "#5a48f0",
          soft: "#efeaff",
          mint: "#2dd4a7",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(16,16,40,.05), 0 8px 24px -12px rgba(16,16,40,.14)",
        lift: "0 2px 4px rgba(16,16,40,.06), 0 16px 40px -16px rgba(80,60,220,.28)",
      },
      borderRadius: { "4xl": "2rem" },
    },
  },
  plugins: [],
};

export default config;
