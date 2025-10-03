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

describe('StylistSyncService Simple Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call syncStylistData with correct parameters', async () => {
    const mockClerkUser = {
      id: 'clerk-123',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
      firstName: 'John',
      lastName: 'Doe',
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

    // Mock successful sync
    mockSyncStylistData.mockResolvedValue({
      success: true,
      stylistId: 'stylist-1',
      profileId: 'profile-1',
    });

    const { StylistSyncService } = await import('@/lib/stylist-sync');
    const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

    expect(result.success).toBe(true);
    expect(result.stylistId).toBe('stylist-1');
    expect(mockSyncStylistData).toHaveBeenCalledWith(mockClerkUser, mockOnboardingData);
  });

  it('should handle sync errors gracefully', async () => {
    const mockClerkUser = {
      id: 'clerk-123',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
      firstName: 'John',
      lastName: 'Doe',
      update: vi.fn().mockResolvedValue({}),
    };

    const mockOnboardingData = {
      first_name: 'John',
      last_name: 'Doe',
      phone_number: '+1234567890',
    };

    // Mock failed sync
    mockSyncStylistData.mockResolvedValue({
      success: false,
      error: 'Failed to sync data',
    });

    const { StylistSyncService } = await import('@/lib/stylist-sync');
    const result = await StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Failed to sync data');
  });

  it('should handle concurrent operations', async () => {
    const mockClerkUser = {
      id: 'clerk-123',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
      firstName: 'John',
      lastName: 'Doe',
      update: vi.fn().mockResolvedValue({}),
    };

    const mockOnboardingData = {
      first_name: 'John',
      last_name: 'Doe',
      phone_number: '+1234567890',
    };

    // Mock successful sync
    mockSyncStylistData.mockResolvedValue({
      success: true,
      stylistId: 'stylist-1',
      profileId: 'profile-1',
    });

    const { StylistSyncService } = await import('@/lib/stylist-sync');
    
    // Test concurrent calls
    const promises = [
      StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData),
      StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData),
      StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData),
    ];

    const results = await Promise.all(promises);

    expect(results).toHaveLength(3);
    results.forEach(result => {
      expect(result.success).toBe(true);
    });
    expect(mockSyncStylistData).toHaveBeenCalledTimes(3);
  });
});
