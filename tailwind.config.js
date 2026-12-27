/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Semantic palette driven by CSS variables (see app/globals.css),
        // so the light/dark toggle flips the whole theme at once.
        canvas: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        soft: "rgb(var(--muted) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        flame: "rgb(var(--flame) / <alpha-value>)",
        gold: "rgb(var(--gold) / <alpha-value>)",
        onaccent: "rgb(var(--on-accent) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "ui-sans-system", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 20px 50px -20px rgb(var(--ink) / 0.25)",
        lift: "0 30px 60px -25px rgb(var(--ink) / 0.35)",
        glow: "0 12px 40px -8px rgb(var(--accent) / 0.55)",
      },
      keyframes: {
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        steam: {
          "0%": { transform: "translateY(0) scaleX(1)", opacity: "0" },
          "25%": { opacity: "0.9" },
          "55%": { transform: "translateY(-14px) scaleX(1.4)", opacity: "0.35" },
          "100%": { transform: "translateY(-26px) scaleX(2)", opacity: "0" },
        },
        floaty: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        spinSlow: {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        loadbar: {
          "0%": { transform: "translateX(-2.5rem)" },
          "100%": { transform: "translateX(6rem)" },
        },
        navslide: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(280%)" },
        },
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        floaty: "floaty 5s ease-in-out infinite",
        spinSlow: "spinSlow 18s linear infinite",
        loadbar: "loadbar 1.1s ease-in-out infinite",
        navslide: "navslide 1s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
