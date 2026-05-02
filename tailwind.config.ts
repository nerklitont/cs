import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Premium dark gambling palette
        bg: {
          DEFAULT: "#0a0a12",
          surface: "#11111c",
          surface2: "#171724",
          card: "#1c1c2c",
          line: "#262640",
        },
        gold: {
          50: "#fdf6e3",
          100: "#fbecc4",
          200: "#f7d989",
          300: "#f1c14d",
          400: "#eaa621",
          500: "#d28a0a",
          600: "#b06b04",
          700: "#825004",
          800: "#5a3702",
          900: "#3a2401",
        },
        violet: {
          glow: "#7c5cff",
        },
        cyan: {
          glow: "#00e0ff",
        },
        // CS:GO rarity colors
        rarity: {
          consumer: "#b0c3d9",
          industrial: "#5e98d9",
          milspec: "#4b69ff",
          restricted: "#8847ff",
          classified: "#d32ce6",
          covert: "#eb4b4b",
          contraband: "#e4ae39",
          extraordinary: "#ffd700",
        },
      },
      backgroundImage: {
        "grid-fade":
          "radial-gradient(circle at 50% 0%, rgba(124,92,255,0.12), transparent 60%)",
        "hero-gradient":
          "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(234,166,33,0.18), transparent 60%)",
      },
      boxShadow: {
        "neon-gold": "0 0 24px rgba(234,166,33,0.35), 0 0 60px rgba(234,166,33,0.18)",
        "neon-violet": "0 0 24px rgba(124,92,255,0.35), 0 0 60px rgba(124,92,255,0.18)",
        "card-glow": "0 0 0 1px rgba(255,255,255,0.04), 0 8px 30px rgba(0,0,0,0.5)",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      animation: {
        shimmer: "shimmer 2.5s linear infinite",
        glow: "glow 2.4s ease-in-out infinite",
        "spin-slow": "spin 4s linear infinite",
        "fade-in": "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        glow: {
          "0%, 100%": { opacity: "0.6", filter: "blur(8px)" },
          "50%": { opacity: "1", filter: "blur(12px)" },
        },
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
