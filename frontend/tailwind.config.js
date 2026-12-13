/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        cinema: "#0B0B0F",
        card: "#16161D",
        "card-elevated": "#1E1E28",
        brand: {
          DEFAULT: "#6D28D9",
          light: "#A78BFA",
          hover: "#5B21B6",
        },
      },
      fontFamily: {
        display: ['"Platypi"', "Georgia", "serif"],
        sans: ['"Poppins"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
