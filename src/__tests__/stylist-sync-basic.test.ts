import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the entire stylist-sync module
const mockSyncStylistData = vi.fn();
const mockCreateStylistProfile = vi.fn();
const mockUpdateStylistProfile = vi.fn();
const mockUploadStylistImages = vi.fn();

vi.mock('@/lib/stylist-sync', () => ({
  StylistSyncService: {
    syncStylistData: mockSyncStylistData,
    createStylistProfile: mockCreateStylistProfile,
    updateStylistProfile: mockUpdateStylistProfile,
    uploadStylistImages: mockUploadStylistImages,
  },
}));

describe('StylistSyncService Basic Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should handle concurrent user creation successfully', async () => {
    // Mock successful operations
    const mockDirectusRequest = vi.fn()
      .mockResolvedValueOnce([]) // No existing profiles
      .mockResolvedValueOnce({ id: 'profile-123' }) // Create profile
      .mockResolvedValueOnce([]) // No existing stylists
      .mockResolvedValueOnce({ id: 'stylist-123' }) // Create stylist
      .mockResolvedValueOnce({ id: 'avatar-123' }) // Upload avatar
      .mockResolvedValueOnce({ id: 'cover-123' }) // Upload cover
      .mockResolvedValueOnce({ id: 'portfolio-123' }) // Upload portfolio
      .mockResolvedValueOnce({}) // Update profile with avatar
      .mockResolvedValueOnce({}) // Update stylist with cover
      .mockResolvedValueOnce({}) // Create portfolio entries
      .mockResolvedValueOnce({}); // Update Clerk metadata

    // Mock Directus client
    const { createDirectus } = await import('@directus/sdk');
    const mockDirectus = {
      request: mockDirectusRequest,
    };
    vi.mocked(createDirectus).mockReturnValue(mockDirectus as any);

    const mockClerkUser = {
      id: 'clerk-123',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
      firstName: 'John',
      lastName: 'Doe',
      imageUrl: 'https://example.com/avatar.jpg',
      publicMetadata: { userType: 'stylist' },
      update: vi.fn().mockResolvedValue({}),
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

    // Test concurrent operations
    const { StylistSyncService } = await import('@/lib/stylist-sync');
    
    const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

    expect(result).toEqual({
      success: true,
      stylistId: 'stylist-123',
    });

    expect(mockDirectusRequest).toHaveBeenCalledTimes(10);
    expect(mockClerkUser.update).toHaveBeenCalledWith({
      publicMetadata: {
        userType: 'stylist',
        directusProfileId: 'profile-123',
        directusStylistId: 'stylist-123',
      },
    });
  });

  it('should handle concurrent user creation failures gracefully', async () => {
    // Mock failure during profile creation
    const mockDirectusRequest = vi.fn()
      .mockRejectedValueOnce(new Error('Database connection failed'));

    const { createDirectus } = await import('@directus/sdk');
    const mockDirectus = {
      request: mockDirectusRequest,
    };
    vi.mocked(createDirectus).mockReturnValue(mockDirectus as any);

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

    const { StylistSyncService } = await import('@/lib/stylist-sync');
    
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
    const mockDirectusRequest = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve([]); // No existing profiles
      } else if (callCount === 2) {
        return Promise.reject(new Error('Profile already exists')); // Race condition
      }
      return Promise.resolve({});
    });

    const { createDirectus } = await import('@directus/sdk');
    const mockDirectus = {
      request: mockDirectusRequest,
    };
    vi.mocked(createDirectus).mockReturnValue(mockDirectus as any);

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

    const { StylistSyncService } = await import('@/lib/stylist-sync');
    
    const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

    expect(result).toEqual({
      success: false,
      error: 'Profile already exists',
    });
  });
});
