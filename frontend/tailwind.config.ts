import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/modules/**/*.{js,ts,jsx,tsx,mdx}',
    './src/hooks/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
    './src/providers/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Colores del proyecto ERP Prisma
        primary: {
          DEFAULT: '#2ecc71',
          dark: '#27ae60',
        },
        secondary: '#f5f7fa',
        accent: '#ffffff',
        'text-main': '#222222',
        'text-secondary': '#666666',
        alert: '#e74c3c',
        'prisma-blue': '#00529c',
        'prisma-green': '#228b22',
        // shadcn/ui semantic colors (para que ring-ring, bg-background, etc. funcionen)
        ring: '#2ecc71',
        border: '#e2e8f0',
        input: '#e2e8f0',
        background: '#ffffff',
        foreground: '#171717',
        muted: {
          DEFAULT: '#f5f7fa',
          foreground: '#666666',
        },
        destructive: {
          DEFAULT: '#e74c3c',
          foreground: '#ffffff',
        },
      },
    },
  },
  plugins: [],
}
export default config
