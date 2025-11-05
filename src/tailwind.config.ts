
import type {Config} from 'tailwindcss';

export default {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      screens: {
        'xs': '375px',
      },
      fontFamily: {
        body: ['Montserrat', 'sans-serif'],
        headline: ['Montserrat', 'sans-serif'],
        code: ['monospace'],
        'open-sans': ['"Open Sans"', 'sans-serif'],
        'red-hat': ['"Red Hat Display"', 'sans-serif'],
        lato: ['"Lato"', 'sans-serif'],
        'nunito-sans': ['"Nunito Sans"', 'sans-serif'],
      },
      boxShadow: {
        'card-primary': '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)',
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          hover: 'hsl(var(--primary) / 0.9)',
          dark: 'hsl(var(--primary) / 0.8)',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        // Paleta gris/negro neutra SIN tinte azul
        'neutral-darkest': '#0a0a0a',
        'neutral-darker': '#141414',
        'neutral-dark': '#1a1a1a',
        'neutral-card': '#1f1f1f',
        'neutral-border': '#2a2a2a',
        'neutral-text': '#a1a1a1',
        
        'brand-orange': '#FF2301',
        'brand-orange-hover': '#E01E00',

        'orange-100': '#fff0ed',

        surface: '#1e293b',
        surfaceLight: '#334155',
        textPrimary: '#f1f5f9',
        textSecondary: '#94a3b8',
        textMuted: '#64748b',
        primaryHover: '#ff8555',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 4px)', /* 8px */
        sm: 'calc(var(--radius) - 8px)', /* 4px */
        full: '9999px',
        xl: '1rem', // 16px
        '2xl': '1.5rem', // 24px
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)',
          },
          to: {
            height: '0',
          },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
       backgroundImage: {
        'gradient-radial': 'radial-gradient(circle, var(--tw-gradient-stops))',
        'card-gradient': 'linear-gradient(135deg, #1f1f1f 0%, #141414 100%)',
        'card-gradient-vertical': 'linear-gradient(180deg, #222222 0%, #1a1a1a 50%, #0f0f0f 100%)',
      }
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
