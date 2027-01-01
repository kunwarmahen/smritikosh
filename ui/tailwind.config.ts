import type { Config } from "tailwindcss";

// The house's colours (src/app/house/house.css), by what they are for.
// Light and dark are the same names, so nothing here needs a dark: twin.
const token = (name: string) => `var(--${name})`;

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: token("paper"), sheet: token("sheet"), sunk: token("sunk"), line: token("line"),
        ink: { DEFAULT: token("ink"), 2: token("ink-2"), 3: token("ink-3") },
        accent: { DEFAULT: token("accent"), ink: token("accent-ink"), soft: token("accent-soft") },
        "on-accent": token("on-accent"),
        haldi: { DEFAULT: token("haldi"), soft: token("haldi-soft") },
        clay: { DEFAULT: token("clay"), soft: token("clay-soft") },
        ok: token("ok"), scrim: token("scrim"),
      },
      fontFamily: {
        sans: token("sans"), mono: token("mono"), title: token("title"),
      },
      fontSize: {
        xs: ["14.5px", "1.45"], sm: ["16px", "1.55"], base: ["16px", "1.55"], lg: ["18px", "1.5"],
      },
    },
  },
  plugins: [],
};

export default config;
