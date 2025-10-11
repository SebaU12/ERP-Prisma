import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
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
      },
    },
  },
  plugins: [],
}
export default config
