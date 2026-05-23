import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#18181b",
        paper: "#f7f2e8",
        ember: "#c2410c",
        moss: "#3f6212",
        tide: "#0f766e",
        plum: "#7e22ce",
      },
      boxShadow: {
        panel: "0 18px 60px rgba(24, 24, 27, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
