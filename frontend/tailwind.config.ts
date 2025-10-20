import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        regions: {
          Europe: "#2563eb",
          America: "#f97316",
          FarEast: "#059669",
          Mediterranean: "#7c3aed",
          Australia: "#facc15",
          MiddleEast: "#dc2626",
          Baltic: "#0ea5e9",
          Atlantic: "#9ca3af"
        }
      }
    }
  },
  plugins: []
} satisfies Config;
