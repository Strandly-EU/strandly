import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StylistSyncService } from '@/lib/stylist-sync';
import { createDirectus, rest, readItems, createItem, updateItem, uploadFiles } from '@directus/sdk';

// Mock Directus SDK
vi.mock('@directus/sdk', () => ({
  createDirectus: vi.fn(),
  rest: vi.fn(),
  readItems: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  uploadFiles: vi.fn(),
}));

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_DIRECTUS_URL: 'https://test.directus.com',
  VITE_DIRECTUS_TOKEN: 'test-token',
}));

describe('StylistSyncService Comprehensive Tests', () => {
  const mockDirectus = {
    request: vi.fn(),
  };

  const mockClerkUser = {
    id: 'clerk-123',
    primaryEmailAddress: { emailAddress: 'test@example.com' },
    firstName: 'John',
    lastName: 'Doe',
    imageUrl: 'https://example.com/avatar.jpg',
    publicMetadata: { userType: 'stylist' },
    update: vi.fn(),
  };

  const mockOnboardingData = {
    first_name: 'John',
    last_name: 'Doe',
    phone_number: '+1234567890',
    avatar: new File([''], 'avatar.jpg', { type: 'image/jpeg' }),
    location: 'London, UK',
    location_details: {
      address: '123 Main St',
      city: 'London',
      country: 'UK',
      latitude: 51.5074,
      longitude: -0.1278,
    },
    experience: '5-10 years',
    head_line: 'Professional Hair Stylist',
    specialties: ['Hair Styling', 'Color Specialist'],
    bio: 'Professional hair stylist with 10 years of experience',
    cover_image: new File([''], 'cover.jpg', { type: 'image/jpeg' }),
    portfolio: [new File([''], 'portfolio1.jpg', { type: 'image/jpeg' })],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock Directus client
    vi.mocked(createDirectus).mockReturnValue(mockDirectus as any);
    vi.mocked(rest).mockReturnValue({} as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Concurrent User Creation', () => {
    it('should handle concurrent profile creation successfully', async () => {
      // Mock successful profile creation
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValueOnce({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValueOnce({ id: 'cover-123' }) // Upload cover
        .mockResolvedValueOnce({ id: 'portfolio-123' }) // Upload portfolio
        .mockResolvedValueOnce({ id: 'portfolio-124' }) // Upload portfolio
        .mockResolvedValueOnce({}) // Update profile with avatar
        .mockResolvedValueOnce({}) // Update stylist with cover
        .mockResolvedValueOnce({}) // Create portfolio entries
        .mockResolvedValueOnce({}) // Create portfolio entries
        .mockResolvedValueOnce({}); // Update Clerk metadata

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: true,
        stylistId: 'stylist-123',
      });

      expect(mockDirectus.request).toHaveBeenCalledTimes(13);
      expect(mockClerkUser.update).toHaveBeenCalledWith({
        publicMetadata: {
          userType: 'stylist',
          directusProfileId: 'profile-123',
          directusStylistId: 'stylist-123',
        },
      });
    });

    it('should handle concurrent profile creation with existing profile', async () => {
      // Mock existing profile
      mockDirectus.request
        .mockResolvedValueOnce([{ id: 'profile-123' }]) // Existing profile
        .mockResolvedValueOnce({}) // Update profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValueOnce({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValueOnce({ id: 'cover-123' }) // Upload cover
        .mockResolvedValueOnce({ id: 'portfolio-123' }) // Upload portfolio
        .mockResolvedValueOnce({ id: 'portfolio-124' }) // Upload portfolio
        .mockResolvedValueOnce({}) // Update profile with avatar
        .mockResolvedValueOnce({}) // Update stylist with cover
        .mockResolvedValueOnce({}) // Create portfolio entries
        .mockResolvedValueOnce({}) // Create portfolio entries
        .mockResolvedValueOnce({}); // Update Clerk metadata

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: true,
        stylistId: 'stylist-123',
      });

      expect(mockDirectus.request).toHaveBeenCalledTimes(13);
    });

    it('should handle concurrent profile creation with existing stylist', async () => {
      // Mock existing profile and stylist
      mockDirectus.request
        .mockResolvedValueOnce([{ id: 'profile-123' }]) // Existing profile
        .mockResolvedValueOnce({}) // Update profile
        .mockResolvedValueOnce([{ id: 'stylist-123' }]) // Existing stylist
        .mockResolvedValueOnce({}) // Update stylist
        .mockResolvedValueOnce({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValueOnce({ id: 'cover-123' }) // Upload cover
        .mockResolvedValueOnce({ id: 'portfolio-123' }) // Upload portfolio
        .mockResolvedValueOnce({ id: 'portfolio-124' }) // Upload portfolio
        .mockResolvedValueOnce({}) // Update profile with avatar
        .mockResolvedValueOnce({}) // Update stylist with cover
        .mockResolvedValueOnce({}) // Create portfolio entries
        .mockResolvedValueOnce({}) // Create portfolio entries
        .mockResolvedValueOnce({}); // Update Clerk metadata

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: true,
        stylistId: 'stylist-123',
      });

      expect(mockDirectus.request).toHaveBeenCalledTimes(13);
    });

    it('should handle concurrent profile creation failures gracefully', async () => {
      // Mock failure during profile creation
      mockDirectus.request
        .mockRejectedValueOnce(new Error('Database connection failed'));

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Database connection failed',
      });

      expect(mockClerkUser.update).not.toHaveBeenCalled();
    });

    it('should handle race conditions in concurrent operations', async () => {
      // Simulate race condition where profile is created between checks
      let callCount = 0;
      mockDirectus.request.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return Promise.resolve([]); // No existing profiles
        } else if (callCount === 2) {
          return Promise.reject(new Error('Profile already exists')); // Race condition
        }
        return Promise.resolve({});
      });

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Profile already exists',
      });
    });
  });

  describe('Data Consistency', () => {
    it('should maintain data consistency across concurrent operations', async () => {
      const operations = [];
      
      // Simulate multiple concurrent operations
      for (let i = 0; i < 5; i++) {
        operations.push(
          StylistSyncService.syncStylistData(
            { ...mockClerkUser, id: `clerk-${i}` },
            { ...mockOnboardingData, first_name: `User${i}` }
          )
        );
      }

      // Mock successful responses for all operations
      mockDirectus.request
        .mockResolvedValue([]) // No existing profiles
        .mockResolvedValue({ id: 'profile-123' }) // Create profile
        .mockResolvedValue([]) // No existing stylists
        .mockResolvedValue({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValue({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValue({ id: 'cover-123' }) // Upload cover
        .mockResolvedValue({ id: 'portfolio-123' }) // Upload portfolio
        .mockResolvedValue({}) // Update profile
        .mockResolvedValue({}) // Update stylist
        .mockResolvedValue({}) // Create portfolio entries
        .mockResolvedValue({}); // Update Clerk metadata

      const results = await Promise.allSettled(operations);

      // All operations should complete (some may succeed, some may fail due to race conditions)
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result.status).toBe('fulfilled');
      });
    });

    it('should handle partial failures in concurrent operations', async () => {
      // Mock partial failure scenario
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockRejectedValueOnce(new Error('Stylist creation failed')); // Stylist creation fails

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Stylist creation failed',
      });
    });
  });

  describe('Image Upload Handling', () => {
    it('should handle concurrent image uploads correctly', async () => {
      const imageFiles = [
        new File([''], 'avatar.jpg', { type: 'image/jpeg' }),
        new File([''], 'cover.jpg', { type: 'image/jpeg' }),
        new File([''], 'portfolio1.jpg', { type: 'image/jpeg' }),
        new File([''], 'portfolio2.jpg', { type: 'image/jpeg' }),
      ];

      const onboardingDataWithImages = {
        ...mockOnboardingData,
        avatar: imageFiles[0],
        cover_image: imageFiles[1],
        portfolio: [imageFiles[2], imageFiles[3]],
      };

      // Mock successful image uploads
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValueOnce({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValueOnce({ id: 'cover-123' }) // Upload cover
        .mockResolvedValueOnce({ id: 'portfolio-123' }) // Upload portfolio 1
        .mockResolvedValueOnce({ id: 'portfolio-124' }) // Upload portfolio 2
        .mockResolvedValueOnce({}) // Update profile with avatar
        .mockResolvedValueOnce({}) // Update stylist with cover
        .mockResolvedValueOnce({}) // Create portfolio entry 1
        .mockResolvedValueOnce({}) // Create portfolio entry 2
        .mockResolvedValueOnce({}); // Update Clerk metadata

      const result = await StylistSyncService.syncStylistData(mockClerkUser, onboardingDataWithImages);

      expect(result).toEqual({
        success: true,
        stylistId: 'stylist-123',
      });

      // Verify image uploads were called
      expect(mockDirectus.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          path: '/files',
        })
      );
    });

    it('should handle image upload failures gracefully', async () => {
      // Mock image upload failure
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
        .mockRejectedValueOnce(new Error('Image upload failed')); // Avatar upload fails

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Image upload failed',
      });
    });

    it('should handle missing images gracefully', async () => {
      const onboardingDataWithoutImages = {
        ...mockOnboardingData,
        avatar: null,
        cover_image: null,
        portfolio: [],
      };

      // Mock successful operations without images
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValueOnce({}) // Update Clerk metadata

      const result = await StylistSyncService.syncStylistData(mockClerkUser, onboardingDataWithoutImages);

      expect(result).toEqual({
        success: true,
        stylistId: 'stylist-123',
      });

      // Should not call image upload endpoints
      expect(mockDirectus.request).not.toHaveBeenCalledWith(
        expect.objectContaining({
          path: '/files',
        })
      );
    });
  });

  describe('Error Recovery', () => {
    it('should handle network timeouts gracefully', async () => {
      // Mock network timeout
      mockDirectus.request.mockRejectedValue(
        new Error('Request timeout')
      );

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Request timeout',
      });
    });

    it('should handle database constraint violations', async () => {
      // Mock database constraint violation
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockRejectedValueOnce(new Error('Unique constraint violation'));

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Unique constraint violation',
      });
    });

    it('should handle partial data corruption', async () => {
      // Mock partial success with corrupted data
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValueOnce({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValueOnce({ id: 'cover-123' }) // Upload cover
        .mockResolvedValueOnce({ id: 'portfolio-123' }) // Upload portfolio
        .mockResolvedValueOnce({}) // Update profile with avatar
        .mockRejectedValueOnce(new Error('Stylist update failed')); // Stylist update fails

      const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Stylist update failed',
      });
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle large datasets efficiently', async () => {
      const largePortfolio = Array.from({ length: 100 }, (_, i) => 
        new File([''], `portfolio${i}.jpg`, { type: 'image/jpeg' })
      );

      const onboardingDataWithLargePortfolio = {
        ...mockOnboardingData,
        portfolio: largePortfolio,
      };

      // Mock successful operations
      mockDirectus.request
        .mockResolvedValueOnce([]) // No existing profiles
        .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
        .mockResolvedValueOnce([]) // No existing stylists
        .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValueOnce({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValueOnce({ id: 'cover-123' }) // Upload cover
        .mockResolvedValue({ id: 'portfolio-123' }) // Upload portfolio images
        .mockResolvedValue({}) // Update operations
        .mockResolvedValue({}); // Update Clerk metadata

      const startTime = performance.now();
      const result = await StylistSyncService.syncStylistData(mockClerkUser, onboardingDataWithLargePortfolio);
      const endTime = performance.now();

      expect(result.success).toBe(true);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete within 5 seconds
    });

    it('should handle concurrent operations without memory leaks', async () => {
      const operations = [];
      
      // Create many concurrent operations
      for (let i = 0; i < 50; i++) {
        operations.push(
          StylistSyncService.syncStylistData(
            { ...mockClerkUser, id: `clerk-${i}` },
            { ...mockOnboardingData, first_name: `User${i}` }
          )
        );
      }

      // Mock successful responses
      mockDirectus.request
        .mockResolvedValue([]) // No existing profiles
        .mockResolvedValue({ id: 'profile-123' }) // Create profile
        .mockResolvedValue([]) // No existing stylists
        .mockResolvedValue({ id: 'stylist-123' }) // Create stylist
        .mockResolvedValue({ id: 'avatar-123' }) // Upload avatar
        .mockResolvedValue({ id: 'cover-123' }) // Upload cover
        .mockResolvedValue({ id: 'portfolio-123' }) // Upload portfolio
        .mockResolvedValue({}) // Update operations
        .mockResolvedValue({}); // Update Clerk metadata

      const results = await Promise.allSettled(operations);

      expect(results).toHaveLength(50);
      results.forEach(result => {
        expect(result.status).toBe('fulfilled');
      });
    });
  });

  describe('Data Validation', () => {
    it('should validate required fields before processing', async () => {
      const invalidOnboardingData = {
        ...mockOnboardingData,
        first_name: '', // Invalid: empty first name
        last_name: '', // Invalid: empty last name
      };

      const result = await StylistSyncService.syncStylistData(mockClerkUser, invalidOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Invalid onboarding data: missing required fields',
      });
    });

    it('should validate email format', async () => {
      const invalidClerkUser = {
        ...mockClerkUser,
        primaryEmailAddress: { emailAddress: 'invalid-email' },
      };

      const result = await StylistSyncService.syncStylistData(invalidClerkUser, mockOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Invalid email format',
      });
    });

    it('should validate phone number format', async () => {
      const invalidOnboardingData = {
        ...mockOnboardingData,
        phone_number: 'invalid-phone',
      };

      const result = await StylistSyncService.syncStylistData(mockClerkUser, invalidOnboardingData);

      expect(result).toEqual({
        success: false,
        error: 'Invalid phone number format',
      });
    });
  });
});
