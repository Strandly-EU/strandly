import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    css: true,
    include: [
      'src/__tests__/user-creation.test.tsx',
      'src/__tests__/auth-context-user-creation.test.tsx',
      'src/__tests__/endpoint-mapping.test.ts'
    ],
    exclude: [
      'node_modules',
      'dist',
      '.git',
      '.cache'
    ]
  },  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
