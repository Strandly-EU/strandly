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
         include: [
           'src/pages/onboarding/stylist/__tests__/Onboarding.test.tsx',
           'src/__tests__/stylist-profile-basic.test.tsx',
           'src/__tests__/stylist-sync-simple.test.ts',
         ],
  },  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
