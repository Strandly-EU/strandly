import { vi } from 'vitest'
import '@testing-library/jest-dom'

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_SUPABASE_URL: 'https://test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test-anon-key',
  VITE_DIRECTUS_URL: 'https://test.directus.com',
  VITE_DIRECTUS_TOKEN: 'test-directus-token'
}))

// Mock @directus/sdk
vi.mock('@directus/sdk', () => ({
  createDirectus: vi.fn(() => ({
    with: vi.fn(() => ({
      request: vi.fn(),
    })),
  })),
  rest: vi.fn(),
  readItems: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  uploadFiles: vi.fn(),
  deleteItem: vi.fn(),
}))

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// Mock scrollTo
global.scrollTo = vi.fn()

// Mock window.open
Object.defineProperty(window, 'open', {
  writable: true,
  value: vi.fn(),
})

// Mock document.createElement for download functionality
const originalCreateElement = document.createElement
Object.defineProperty(document, 'createElement', {
  writable: true,
  value: vi.fn().mockImplementation((tagName) => {
    const element = originalCreateElement.call(document, tagName)
    element.click = vi.fn()
    return element
  }),
})



// Mock console methods to reduce noise in tests
const originalConsoleError = console.error
const originalConsoleWarn = console.warn

beforeEach(() => {
  console.error = vi.fn()
  console.warn = vi.fn()
})

afterEach(() => {
  console.error = originalConsoleError
  console.warn = originalConsoleWarn
})
