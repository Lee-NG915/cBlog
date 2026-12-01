/** @type {import('tailwindcss').Config} */
const systemSansFontFamily = [
  "system-ui",
  "-apple-system",
  "PingFang SC",
  "Hiragino Sans GB",
  "Microsoft YaHei",
  "sans-serif",
];

const mapleFontFamily = [
  "Maple Mono NF CN",
  "Maple Mono",
  "ui-monospace",
  "SFMono-Regular",
  "Cascadia Code",
  "Roboto Mono",
  "Consolas",
  "Liberation Mono",
  "Menlo",
  "PingFang SC",
  "Hiragino Sans GB",
  "Microsoft YaHei",
  "monospace",
];

module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        // 全站与后台统一零外部请求的系统中文无衬线栈；保留 display/serif 别名兼容存量排版类
        sans: systemSansFontFamily,
        display: systemSansFontFamily,
        serif: systemSansFontFamily,
        mono: mapleFontFamily,
      },
      colors: {
        // 主强调色与知识库后台 (--sage) 及社媒知识卡 (#495133 深苔绿) 对齐
        primary: {
          50: "#EEF2E8",
          100: "#DCE5D2",
          200: "#BCCCAE",
          300: "#9BB189",
          400: "#7E9869",
          500: "#667A54",
          600: "#526847",
          700: "#495133",
          800: "#394128",
          900: "#262C1B",
        },
        accent: {
          sage: "#526847",
          terra: "#9C4527",
          blue: "#315F72",
          gold: "#C08B2C",
          rose: "#9D4D4D",
        },
        background: {
          light: "#F6F1EA",
          dark: "#191715",
        },
        surface: {
          light: "#FFFAF3",
          strong: "#F2ECE1",
          dark: "#24211E",
        },
        ink: {
          DEFAULT: "#22201D",
          muted: "#5F574E",
          soft: "#73685D",
        },
        line: {
          light: "#DED5C7",
          strong: "#C8BEAE",
          dark: "#403A34",
        },
      },
      boxShadow: {
        editorial: "0 18px 50px rgba(48, 44, 36, 0.10)",
        "editorial-sm": "0 10px 28px rgba(48, 44, 36, 0.07)",
      },
      transitionProperty: {
        colors: "color, background-color, border-color",
      },
    },
  },
  plugins: [],
};
