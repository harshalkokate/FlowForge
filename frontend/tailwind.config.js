/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0A0A0F",
          panel: "#12121C",
          grid: "#1a1a2e",
        },
        border: {
          DEFAULT: "#2a2a3e",
        },
        accent: {
          DEFAULT: "#4F8EF7",
        },
        category: {
          ingestion: "#3B82F6",
          transform: "#8B5CF6",
          load: "#10B981",
          control: "#F59E0B",
          llm: "#EC4899",
        },
        state: {
          error: "#EF4444",
          warning: "#F59E0B",
          success: "#10B981",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
        sans: ["DM Sans", "ui-sans-serif", "system-ui"],
      },
      borderRadius: {
        node: "8px",
      },
      keyframes: {
        "slide-up": {
          "0%": { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "slide-up": "slide-up 250ms ease-out",
        "fade-in": "fade-in 200ms ease-out",
      },
    },
  },
  plugins: [],
};
