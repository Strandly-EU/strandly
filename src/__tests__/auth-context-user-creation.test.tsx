import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider } from '@/contexts/FinalAuthContext';
import { useUser } from '@clerk/clerk-react';
import directus, { createItem } from '@/lib/directus-client';

// Mock Clerk
vi.mock('@clerk/clerk-react', () => ({
  useUser: vi.fn(),
}));

// Mock Directus
vi.mock('@/lib/directus-client', () => ({
  default: {
    request: vi.fn(),
  },
  createItem: vi.fn(),
}));

// Mock console methods to capture logs
const mockConsoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});
const mockConsoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
const mockConsoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

describe('Auth Context User Creation', () => {
  const mockClerkUser = {
    id: 'clerk_test_123',
    emailAddresses: [{ emailAddress: 'test@example.com' }],
    firstName: 'Test',
    lastName: 'User',
    imageUrl: 'https://example.com/avatar.jpg',
    unsafeMetadata: { userType: 'client' },
    publicMetadata: {},
    createdAt: new Date('2024-01-01T00:00:00Z'),
  };

  const mockDirectusResponse = {
    id: 'directus_123',
    email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    clerk_user_id: 'clerk_test_123',
    role: 'client',
    date_created: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useUser as any).mockReturnValue({
      user: mockClerkUser,
      isLoaded: true,
    });
    (directus.request as any).mockResolvedValue(mockDirectusResponse);
    (createItem as any).mockReturnValue({
      method: 'POST',
      path: '/items/users',
      body: expect.any(Object),
    });
  });

  describe('Client User Creation', () => {
    it('should create client user in users collection', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        // Wait for the auth context to process the Clerk user
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(directus.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          path: '/items/users',
        })
      );
    });

    it('should log debugging information for client creation', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(mockConsoleLog).toHaveBeenCalledWith('🔍 DEBUG: User Type Detection');
      expect(mockConsoleLog).toHaveBeenCalledWith('  - Clerk User ID: clerk_test_123');
      expect(mockConsoleLog).toHaveBeenCalledWith('  - Email: test@example.com');
      expect(mockConsoleLog).toHaveBeenCalledWith('  - First Name: Test');
      expect(mockConsoleLog).toHaveBeenCalledWith('  - Last Name: User');
      expect(mockConsoleLog).toHaveBeenCalledWith('  - Detected User Type: client');
    });

    it('should log Directus user data being sent', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(mockConsoleLog).toHaveBeenCalledWith('📝 DEBUG: Directus User Data');
      expect(mockConsoleLog).toHaveBeenCalledWith('  - Data to be sent:', expect.any(String));
    });

    it('should log success message when client is created', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(mockConsoleLog).toHaveBeenCalledWith('🔄 Creating client in Directus users collection...');
      expect(mockConsoleLog).toHaveBeenCalledWith('✅ Client created in Directus successfully!');
      expect(mockConsoleLog).toHaveBeenCalledWith('🎉 User creation completed successfully!');
    });
  });

  describe('Stylist User Creation', () => {
    const mockStylistUser = {
      ...mockClerkUser,
      unsafeMetadata: { userType: 'stylist' },
    };

    beforeEach(() => {
      (useUser as any).mockReturnValue({
        user: mockStylistUser,
        isLoaded: true,
      });
    });

    it('should create stylist user in stylists collection', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(directus.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          path: '/items/stylists',
        })
      );
    });

    it('should log debugging information for stylist creation', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(mockConsoleLog).toHaveBeenCalledWith('  - Detected User Type: stylist');
      expect(mockConsoleLog).toHaveBeenCalledWith('🔄 Creating stylist in Directus stylists collection...');
      expect(mockConsoleLog).toHaveBeenCalledWith('✅ Stylist created in Directus successfully!');
    });
  });

  describe('Error Handling', () => {
    it('should handle Directus creation errors', async () => {
      const mockError = new Error('Directus creation failed');
      (directus.request as any).mockRejectedValue(mockError);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(mockConsoleError).toHaveBeenCalledWith('❌ Directus creation failed:', mockError);
      expect(mockConsoleError).toHaveBeenCalledWith('  - Error type: object');
      expect(mockConsoleError).toHaveBeenCalledWith('  - Error message: Directus creation failed');
      expect(mockConsoleWarn).toHaveBeenCalledWith('⚠️ Could not create user in Directus. User will be created in Clerk only.');
    });

    it('should handle missing user type gracefully', async () => {
      const mockUserWithoutType = {
        ...mockClerkUser,
        unsafeMetadata: {},
        publicMetadata: {},
      };

      (useUser as any).mockReturnValue({
        user: mockUserWithoutType,
        isLoaded: true,
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(mockConsoleLog).toHaveBeenCalledWith('  - Detected User Type: client');
    });
  });

  describe('User Data Structure', () => {
    it('should send correct data structure to Directus', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AuthProvider>{children}</AuthProvider>
      );

      renderHook(() => {}, { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      const expectedData = {
        clerk_user_id: 'clerk_test_123',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        avatar: 'https://example.com/avatar.jpg',
        verified: false,
        date_created: '2024-01-01T00:00:00.000Z',
        role: 'client',
      };

      expect(directus.request).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expectedData,
        })
      );
    });
  });
});
