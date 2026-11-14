import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "selector",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    // Class strings exported from helpers (e.g. POP_CLASS in src/lib/motion.ts).
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        // Reactive Resume interaction surfaces and text roles
        hover: "hsl(var(--hover))",
        press: "hsl(var(--press))",
        "ink-3": "hsl(var(--ink-3))",
        "accent-soft": "hsl(var(--accent-soft))",
        "accent-text": "hsl(var(--accent-text))",
        "forest-deep": "hsl(var(--forest-deep))",
        "accent-card": {
          DEFAULT: "hsl(var(--accent-card-bg))",
          foreground: "hsl(var(--accent-card-fg))",
          border: "hsl(var(--accent-card-border))",
          muted: "hsl(var(--accent-card-muted))",
        },
        warn: {
          DEFAULT: "hsl(var(--warn))",
          soft: "hsl(var(--warn-soft))",
          text: "hsl(var(--warn-text))",
        },
        danger: {
          DEFAULT: "hsl(var(--danger))",
          soft: "hsl(var(--danger-soft))",
          text: "hsl(var(--danger-text))",
        },
        info: {
          DEFAULT: "hsl(var(--info))",
          soft: "hsl(var(--info-soft))",
          text: "hsl(var(--info-text))",
        },
        // Terminal and code surfaces: always dark, in the dark theme's warm ink tones,
        // whatever the page theme (InteractiveTerminal, case-study config blocks).
        term: {
          DEFAULT: "hsl(var(--term-bg))",
          chrome: "hsl(var(--term-chrome))",
          key: "hsl(var(--term-key))",
          line: "hsl(var(--term-line))",
          fg: "hsl(var(--term-fg))",
          "fg-2": "hsl(var(--term-fg-2))",
          muted: "hsl(var(--term-muted))",
          accent: "hsl(var(--term-accent))",
          warn: "hsl(var(--term-warn))",
          info: "hsl(var(--term-info))",
          error: "hsl(var(--term-error))",
        },
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      // Type scale from Reactive Resume's DESIGN.md. Display sizes are Newsreader (font-serif),
      // everything from heading down is Hanken Grotesk. `micro` is this site's one addition:
      // dense chips and eyebrow labels, which used to be a mix of 10 px and 11 px.
      fontSize: {
        display: ["2.75rem", { lineHeight: "3rem" }], // 44/48
        title: ["1.875rem", { lineHeight: "2.25rem" }], // 30/36
        "sheet-title": ["1.375rem", { lineHeight: "1.75rem" }], // 22/28
        heading: ["1.25rem", { lineHeight: "1.75rem" }], // 20/28
        "section-heading": ["1.0625rem", { lineHeight: "1.5rem" }], // 17/24
        label: ["0.9375rem", { lineHeight: "1.375rem" }], // 15/22
        body: ["0.9375rem", { lineHeight: "1.5rem" }], // 15/24
        ui: ["0.875rem", { lineHeight: "1.25rem" }], // 14/20
        small: ["0.8125rem", { lineHeight: "1.125rem" }], // 13/18
        caption: ["0.75rem", { lineHeight: "1rem" }], // 12/16
        micro: ["0.6875rem", { lineHeight: "0.875rem" }], // 11/14
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        e1: "var(--shadow-1)",
        e2: "var(--shadow-2)",
        e3: "var(--shadow-3)",
        page: "var(--shadow-page)",
      },
      transitionDuration: {
        quick: "var(--d1)",
        standard: "var(--d2)",
        emphasized: "var(--d3)",
        exit: "calc(var(--d2) * 0.7)",
      },
      transitionTimingFunction: {
        enter: "var(--ease)",
        "out-strong": "var(--ease-out-strong)",
        "in-out-strong": "var(--ease-in-out-strong)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        'fade-in-up': {
          '0%': {
            opacity: '0',
            transform: 'translateY(10px)',
          },
          '100%': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        'pop-in': {
          '0%': {
            transform: 'scale(0.9)',
            opacity: '0.7',
          },
          '50%': {
            transform: 'scale(1.05)',
            opacity: '1',
          },
          '100%': {
            transform: 'scale(1)',
            opacity: '1',
          },
        },
        'slide-down-fade-in': {
          '0%': {
            opacity: '0',
            transform: 'translateY(-20px)',
          },
          '100%': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        'slide-in-from-left': {
          '0%': {
            transform: 'translateX(-100%)',
            opacity: '0',
          },
          '100%': {
            transform: 'translateX(0)',
            opacity: '1',
          },
        },
        'flip-in': {
          '0%': {
            transform: 'rotateY(90deg)',
            opacity: '0',
          },
          '100%': {
            transform: 'rotateY(0)',
            opacity: '1',
          },
        },
        'flip-out': {
          '0%': {
            transform: 'rotateY(0)',
            opacity: '1',
          },
          '100%': {
            transform: 'rotateY(90deg)',
            opacity: '0',
          },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        'fade-in-up': 'fade-in-up 0.5s ease-out forwards',
        'fade-in-up-d1': 'fade-in-up 0.5s ease-out 0.1s forwards',
        'fade-in-up-d2': 'fade-in-up 0.5s ease-out 0.2s forwards',
        'fade-in-up-d3': 'fade-in-up 0.5s ease-out 0.3s forwards',
        'pop-in': 'pop-in 0.3s ease-out',
        'slide-down-fade-in': 'slide-down-fade-in 0.5s ease-out',
        'slide-in-from-left': 'slide-in-from-left 0.5s ease-out',
        'flip-in': 'flip-in 0.5s ease-out',
        'flip-out': 'flip-out 0.5s ease-in',
      },
      screens: {
        xs: "420px",
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1536px",
        "3xl": "1920px",
        "4xl": "2560px",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("@tailwindcss/typography"),
    // Custom plugin for iOS-specific improvements and state variants
    function ({ addUtilities, addVariant }: { addUtilities: any; addVariant: any }) {
      addUtilities({
        ".ios-prevent-zoom": {
          "@media (max-width: 639px)": {
            "font-size": "16px !important",
          },
          "@media (min-width: 640px)": {
            "font-size": "0.875rem !important",
          },
        },
      });
      addVariant("state-open", '&[data-state="open"]');
      addVariant("state-closed", '&[data-state="closed"]');
    },
  ],
};
export default config;
