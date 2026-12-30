import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        brand: {
          50: "#FFF3F0",
          100: "#FFE3DC",
          200: "#FFC9BD",
          300: "#FFA38E",
          400: "#FF7456",
          500: "#FF5A36",
          600: "#E64320",
          700: "#C03316",
          800: "#9E2D17",
          900: "#822A1A",
        },
        indigoBrand: {
          50: "#EEF2FF",
          100: "#E0E7FF",
          500: "#6366F1",
          600: "#4338CA",
          700: "#3730A3",
        },
        surface: {
          canvas: "#F7F8FA",
          card: "#FFFFFF",
          muted: "#F1F3F6",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.08)",
        "card-hover":
          "0 4px 12px rgba(15, 23, 42, 0.06), 0 18px 36px -14px rgba(15, 23, 42, 0.14)",
        modal: "0 24px 64px -16px rgba(15, 23, 42, 0.28)",
      },
    },
  },
  plugins: [],
};

export default config;
