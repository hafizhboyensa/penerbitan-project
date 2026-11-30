/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        inter: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        lora: ["Lora", "ui-serif", "Georgia", "serif"],
        mono: ["Consolas", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // Palet utama "Langsung Terbit"
        navy: {
          50: "#E1E9F2",
          100: "#C3D2E4",
          200: "#94AECB",
          300: "#6A8BB2",
          400: "#45556C",
          500: "#314158",
          600: "#284870",
          700: "#1E3A5F",
          800: "#172E4B",
          900: "#0F2036",
          950: "#0B1626",
        },
        amber: {
          300: "#FFB900",
          400: "#FE9A00",
          500: "#E58B00",
        },
        ink: "#0F172B",
        muted: "#45556C",
        "muted-light": "#62748E",
        line: "#E2E8F0",
        surface: "#F8FAFC",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(15,23,42,0.04), 0 4px 16px -4px rgba(15,23,42,0.08)",
        panel: "0 12px 40px -8px rgba(15,23,42,0.22)",
      },
    },
  },
  plugins: [],
};
