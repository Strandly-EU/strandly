import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.ts'],
    css: true,
    include: ['src/pages/onboarding/stylist/__tests__/Onboarding.test.tsx'],
  },  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
