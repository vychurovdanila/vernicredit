import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-manrope)", "system-ui", "sans-serif"],
      },
      colors: {
        primary: "#1D4ED8",
        "primary-dark": "#1E40AF",
        surface: "#F4F7FB",
        "surface-blue": "#EFF6FF",
      },
    },
  },
  plugins: [],
};

export default config;

