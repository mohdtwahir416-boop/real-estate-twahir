import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand — Royal Blue
        primary: {
          50:  "#EEF2FF",
          100: "#E0E7FF",
          200: "#C7D7FE",
          300: "#A5B8FC",
          400: "#818CF8",
          500: "#1A3C8B",   // Royal Blue (main)
          600: "#153072",
          700: "#102459",
          800: "#0B1840",
          900: "#060C27",
        },
        // Accent — Electric Blue
        accent: {
          50:  "#EFF6FF",
          100: "#DBEAFE",
          200: "#BFDBFE",
          300: "#93C5FD",
          400: "#60A5FA",
          500: "#0070F3",   // Electric Blue (main)
          600: "#005CC4",
          700: "#004895",
          800: "#003466",
          900: "#002037",
        },
        // Semantic
        success: { DEFAULT: "#10B981", light: "#D1FAE5", dark: "#065F46" },
        warning: { DEFAULT: "#F59E0B", light: "#FEF3C7", dark: "#92400E" },
        error:   { DEFAULT: "#EF4444", light: "#FEE2E2", dark: "#991B1B" },
        // Neutral
        surface:   "#FFFFFF",
        background: "#F8F9FA",
        border:    "#E5E7EB",
        muted:     "#6B7280",
      },
      fontFamily: {
        sans:     ["Inter", "system-ui", "sans-serif"],
        heading:  ["Poppins", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-xl": ["4.5rem",   { lineHeight: "1.1",  fontWeight: "700" }],
        "display-lg": ["3.75rem",  { lineHeight: "1.1",  fontWeight: "700" }],
        "display-md": ["3rem",     { lineHeight: "1.15", fontWeight: "700" }],
        "display-sm": ["2.25rem",  { lineHeight: "1.2",  fontWeight: "700" }],
      },
      borderRadius: {
        card:  "0.75rem",
        input: "0.5rem",
        pill:  "9999px",
      },
      boxShadow: {
        card:    "0 4px 24px rgba(0,0,0,0.08)",
        "card-hover": "0 8px 40px rgba(0,0,0,0.14)",
        glass:   "0 8px 32px rgba(26,60,139,0.10)",
        "inner-glow": "inset 0 0 0 1px rgba(255,255,255,0.1)",
      },
      backgroundImage: {
        "hero-gradient": "linear-gradient(135deg, #0B1840 0%, #1A3C8B 50%, #0070F3 100%)",
        "card-gradient": "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(248,249,250,0.95) 100%)",
        "glass-gradient": "linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)",
        "accent-gradient": "linear-gradient(135deg, #0070F3 0%, #1A3C8B 100%)",
        "cta-gradient": "linear-gradient(135deg, #1A3C8B 0%, #0070F3 100%)",
      },
      animation: {
        "fade-in":       "fadeIn 0.3s ease-out",
        "fade-in-up":    "fadeInUp 0.4s ease-out",
        "slide-in-right":"slideInRight 0.3s ease-out",
        "slide-in-left": "slideInLeft 0.3s ease-out",
        "scale-in":      "scaleIn 0.2s ease-out",
        "pulse-soft":    "pulseSoft 2s cubic-bezier(0.4,0,0.6,1) infinite",
        "shimmer":       "shimmer 1.5s infinite",
        "float":         "float 3s ease-in-out infinite",
        "bounce-soft":   "bounceSoft 1s infinite",
      },
      keyframes: {
        fadeIn:       { from: { opacity: "0" }, to: { opacity: "1" } },
        fadeInUp:     { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        slideInRight: { from: { opacity: "0", transform: "translateX(-16px)" }, to: { opacity: "1", transform: "translateX(0)" } },
        slideInLeft:  { from: { opacity: "0", transform: "translateX(16px)" }, to: { opacity: "1", transform: "translateX(0)" } },
        scaleIn:      { from: { opacity: "0", transform: "scale(0.95)" }, to: { opacity: "1", transform: "scale(1)" } },
        pulseSoft:    { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.6" } },
        shimmer:      { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        float:        { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        bounceSoft:   { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-4px)" } },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

export default config;
