import '@testing-library/jest-dom';
import { vi, beforeEach, afterEach } from 'vitest';
import React from 'react';

// Mock Clerk
vi.mock('@clerk/clerk-react', () => ({
  useUser: () => ({
    user: {
      id: 'test_user_123',
      firstName: 'Test',
      lastName: 'User',
      primaryEmailAddress: { emailAddress: 'test@example.com' }
    },
    isLoaded: true,
  }),
  useAuth: () => ({
    isSignedIn: false,
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
  ClerkProvider: ({ children }: { children: any }) => children,
  ClerkProviderWithNavigate: ({ children }: { children: any }) => children,
  UserButton: () => React.createElement('div', { 'data-testid': 'user-button' }, 'User Button'),
  SignIn: () => React.createElement('div', { 'data-testid': 'sign-in' }, 'Sign In Component'),
}));

// Mock directus-client
vi.mock('@/lib/directus-client', () => ({
  readItems: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
}));

// Mock simple-directus-api
vi.mock('@/lib/simple-directus-api', () => ({
  simpleDirectusApi: {
    readItems: vi.fn(),
    createItem: vi.fn(),
    updateItem: vi.fn(),
    deleteItem: vi.fn(),
    createUserProfile: vi.fn(),
    createOrGetClientProfile: vi.fn(),
    createOrGetStylistProfile: vi.fn(),
    getStylists: vi.fn(),
    updateStylistLocation: vi.fn(),
  },
}));

// Mock auth contexts
vi.mock('@/contexts/UnifiedAuthContext', () => ({
  useUnifiedAuth: () => ({
    user: {
      id: 'test_user_123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      userType: 'stylist',
      directusId: 'directus_123',
      phone: '+1234567890',
      avatar: null,
      bio: 'Test bio',
      isVerified: true,
      status: 'active',
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    hasPermission: vi.fn(() => true),
    hasRole: vi.fn(() => true),
  }),
  UnifiedAuthProvider: ({ children }: { children: any }) => children,
}));

// Mock useStylistAuth hook
vi.mock('@/contexts/StylistAuthContext', () => ({
  useStylistAuth: () => ({
    user: {
      id: 'test_stylist_123',
      email: 'stylist@example.com',
      firstName: 'Stylist',
      lastName: 'User',
      userType: 'stylist',
      directusId: 'stylist_123',
      phone: '+1234567890',
      avatar: null,
      bio: 'Professional stylist',
      isVerified: true,
      status: 'active',
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    hasPermission: vi.fn(() => true),
    hasRole: vi.fn(() => true),
  }),
  StylistAuthProvider: ({ children }: { children: any }) => children,
}));

// Mock environment variables
Object.defineProperty(import.meta, 'env', {
  value: {
    VITE_DIRECTUS_URL: '/api',
    VITE_DIRECTUS_TOKEN: 'test_token',
    VITE_CLERK_PUBLISHABLE_KEY: 'pk_test_mock',
  },
  writable: true,
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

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
});

// Mock console methods to reduce noise in tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeEach(() => {
  console.error = vi.fn();
  console.warn = vi.fn();
});

afterEach(() => {
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
  vi.clearAllMocks();
});
