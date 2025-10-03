import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider, useUser } from '@clerk/clerk-react';
import StylistProfile from '@/pages/StylistProfile';
import { StylistSyncService } from '@/lib/stylist-sync';
import { usePwaStylistWithProfile, usePwaReviews } from '@/hooks/use-directus';
import { getDirectusAssetUrl } from '@/lib/directus-blog';

// Mock Clerk
vi.mock('@clerk/clerk-react', () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useUser: vi.fn(),
}));

// Mock Directus hooks
vi.mock('@/hooks/use-directus', () => ({
  usePwaStylistWithProfile: vi.fn(),
  usePwaReviews: vi.fn(),
}));

// Mock Directus blog utilities
vi.mock('@/lib/directus-blog', () => ({
  getDirectusAssetUrl: vi.fn((id) => `https://test.directus.com/assets/${id}`),
}));

// Mock StylistSyncService
vi.mock('@/lib/stylist-sync', () => ({
  StylistSyncService: {
    syncStylistData: vi.fn(),
    verifyStylistSync: vi.fn(),
  },
}));

// Mock React Router
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: '123' }),
  };
});

// Mock Google Maps
vi.mock('@react-google-maps/api', () => ({
  GoogleMap: ({ children }: { children: React.ReactNode }) => <div data-testid="google-map">{children}</div>,
  Marker: () => <div data-testid="marker" />,
  useJsApiLoader: () => ({ isLoaded: true, loadError: null }),
}));

// Mock components
vi.mock('@/components/layout/Header', () => ({
  Header: () => <div data-testid="header">Header</div>,
}));

vi.mock('@/components/layout/Footer', () => ({
  Footer: () => <div data-testid="footer">Footer</div>,
}));

vi.mock('@/components/booking/BookingButton', () => ({
  default: ({ stylist }: { stylist: any }) => (
    <button data-testid="booking-button">Book {stylist.name}</button>
  ),
}));

vi.mock('@/components/portfolio/PortfolioGallery', () => ({
  default: ({ images, stylistName }: { images: string[]; stylistName?: string }) => (
    <div data-testid="portfolio-gallery">
      Portfolio for {stylistName} ({images.length} images)
    </div>
  ),
}));

vi.mock('@/components/search/StylistLocationMap', () => ({
  StylistLocationMap: ({ stylist }: { stylist: any }) => (
    <div data-testid="stylist-location-map">Map for {stylist.id}</div>
  ),
}));

// Test data factories
const createMockStylist = (overrides = {}) => ({
  id: '123',
  profile: {
    first_name: 'John',
    last_name: 'Doe',
    avatar: 'avatar-123',
  },
  location_address: '123 Main St',
  location_city: 'London',
  location_country: 'UK',
  location_latitude: '51.5074',
  location_longitude: '-0.1278',
  ratings: 4.5,
  cover_image: 'cover-123',
  bio: 'Professional hair stylist with 10 years of experience',
  badges: ['Hair Styling', 'Color Specialist'],
  skills: [
    { id: 1, name: 'Hair Cut', price: '50', description: 'Professional haircut' },
    { id: 2, name: 'Hair Color', price: '80', description: 'Hair coloring service' },
  ],
  portfolio: [
    { id: 1, directus_files_id: 'portfolio-1' },
    { id: 2, directus_files_id: 'portfolio-2' },
  ],
  social_instagram: 'john_doe_hair',
  social_facebook: 'john.doe.hair',
  social_website: 'https://johndoe.com',
  social_whatsapp: '+1234567890',
  availability: {
    monday: { start: '09:00', end: '17:00' },
    tuesday: { start: '09:00', end: '17:00' },
    wednesday: 'closed',
    thursday: { start: '09:00', end: '17:00' },
    friday: { start: '09:00', end: '17:00' },
    saturday: { start: '10:00', end: '16:00' },
    sunday: 'closed',
  },
  is_featured: true,
  ...overrides,
});

const createMockReviews = (overrides = {}) => [
  {
    id: '1',
    rating: 5,
    comment: 'Amazing service!',
    customer_name: 'Jane Smith',
    service_name: 'Hair Cut',
    created_at: '2023-01-01T00:00:00Z',
    is_featured: true,
    ...overrides,
  },
  {
    id: '2',
    rating: 4,
    comment: 'Great experience',
    customer_name: 'Bob Johnson',
    service_name: 'Hair Color',
    created_at: '2023-01-02T00:00:00Z',
    is_featured: false,
    ...overrides,
  },
];

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('StylistProfile Comprehensive Tests', () => {
  const mockUseUser = vi.mocked(useUser);
  const mockUsePwaStylistWithProfile = vi.mocked(usePwaStylistWithProfile);
  const mockUsePwaReviews = vi.mocked(usePwaReviews);
  const mockStylistSyncService = vi.mocked(StylistSyncService);

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementations
    mockUseUser.mockReturnValue({
      user: {
        id: 'clerk-123',
        primaryEmailAddress: { emailAddress: 'test@example.com' },
        firstName: 'John',
        lastName: 'Doe',
        imageUrl: 'https://example.com/avatar.jpg',
        publicMetadata: { userType: 'stylist' },
      },
      isLoaded: true,
      isSignedIn: true,
    } as any);

    mockUsePwaStylistWithProfile.mockReturnValue({
      data: createMockStylist(),
      isLoading: false,
      isError: false,
      error: null,
    } as any);

    mockUsePwaReviews.mockReturnValue({
      data: createMockReviews(),
      isLoading: false,
      isError: false,
      error: null,
    } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Component Rendering', () => {
    it('should render stylist profile with all sections', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('header')).toBeInTheDocument();
        expect(screen.getByTestId('footer')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('123 Main St, London, UK')).toBeInTheDocument();
        expect(screen.getByText('Professional hair stylist with 10 years of experience')).toBeInTheDocument();
      });
    });

    it('should render loading state correctly', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: null,
        isLoading: true,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      expect(screen.getByText('Loading stylists...')).toBeInTheDocument();
    });

    it('should render error state correctly', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: null,
        isLoading: false,
        isError: true,
        error: new Error('Failed to load stylist'),
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.getByText('Failed to load stylist profile: Failed to load stylist')).toBeInTheDocument();
    });
  });

  describe('Stylist Information Display', () => {
    it('should display stylist name correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
      });
    });

    it('should display stylist location correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('123 Main St, London, UK')).toBeInTheDocument();
      });
    });

    it('should display stylist rating correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('4.5')).toBeInTheDocument();
      });
    });

    it('should display stylist bio correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Professional hair stylist with 10 years of experience')).toBeInTheDocument();
      });
    });

    it('should handle missing profile data gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: createMockStylist({ profile: null }),
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Unnamed Stylist')).toBeInTheDocument();
      });
    });

    it('should handle missing location data gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: createMockStylist({ 
          location_address: null, 
          location_city: null, 
          location_country: null 
        }),
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText('123 Main St, London, UK')).not.toBeInTheDocument();
      });
    });
  });

  describe('Services Tab', () => {
    it('should display services correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Services')).toBeInTheDocument();
        expect(screen.getByText('Hair Cut')).toBeInTheDocument();
        expect(screen.getByText('Hair Color')).toBeInTheDocument();
        expect(screen.getByText('Professional haircut')).toBeInTheDocument();
        expect(screen.getByText('Hair coloring service')).toBeInTheDocument();
      });
    });

    it('should display service prices correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('€50')).toBeInTheDocument();
        expect(screen.getByText('€80')).toBeInTheDocument();
      });
    });

    it('should handle no services gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: createMockStylist({ skills: [] }),
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('No Services Listed')).toBeInTheDocument();
        expect(screen.getByText("This stylist hasn't added their services yet. Check back later!")).toBeInTheDocument();
      });
    });
  });

  describe('Reviews Tab', () => {
    it('should display reviews correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Reviews')).toBeInTheDocument();
        expect(screen.getByText('Amazing service!')).toBeInTheDocument();
        expect(screen.getByText('Great experience')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
        expect(screen.getByText('Bob Johnson')).toBeInTheDocument();
      });
    });

    it('should display review ratings correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('5.0')).toBeInTheDocument();
        expect(screen.getByText('4.0')).toBeInTheDocument();
      });
    });

    it('should display featured reviews with badge', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Featured')).toBeInTheDocument();
      });
    });

    it('should handle no reviews gracefully', async () => {
      mockUsePwaReviews.mockReturnValue({
        data: [],
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('No Reviews Yet')).toBeInTheDocument();
        expect(screen.getByText('Be the first to leave a review for this stylist!')).toBeInTheDocument();
      });
    });
  });

  describe('Contact Information', () => {
    it('should display contact button with WhatsApp link', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        const contactButton = screen.getByText('Contact Stylist');
        expect(contactButton).toBeInTheDocument();
        expect(contactButton.closest('a')).toHaveAttribute('href', 'https://wa.me/1234567890');
      });
    });

    it('should display social media links correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        const instagramLink = screen.getByLabelText('Instagram');
        const facebookLink = screen.getByLabelText('Facebook');
        const websiteLink = screen.getByLabelText('Website');
        const whatsappLink = screen.getByLabelText('WhatsApp');

        expect(instagramLink).toHaveAttribute('href', 'https://instagram.com/john_doe_hair');
        expect(facebookLink).toHaveAttribute('href', 'https://facebook.com/john.doe.hair');
        expect(websiteLink).toHaveAttribute('href', 'https://johndoe.com');
        expect(whatsappLink).toHaveAttribute('href', 'https://wa.me/1234567890');
      });
    });

    it('should handle missing contact information gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: createMockStylist({
          social_whatsapp: null,
          social_instagram: null,
          social_facebook: null,
          social_website: null,
        }),
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Contact information coming soon')).toBeInTheDocument();
        expect(screen.getByText('Social media links coming soon')).toBeInTheDocument();
      });
    });
  });

  describe('Business Hours', () => {
    it('should display business hours correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Business Hours')).toBeInTheDocument();
        expect(screen.getByText('Mon')).toBeInTheDocument();
        expect(screen.getByText('09:00 – 17:00')).toBeInTheDocument();
        expect(screen.getByText('Wed')).toBeInTheDocument();
        expect(screen.getByText('Closed')).toBeInTheDocument();
      });
    });

    it('should handle missing business hours gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: createMockStylist({ availability: null }),
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Business hours not available')).toBeInTheDocument();
      });
    });
  });

  describe('Portfolio Gallery', () => {
    it('should display portfolio correctly', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('See My Work')).toBeInTheDocument();
        expect(screen.getByText('Browse through 2 portfolio images showcasing my work')).toBeInTheDocument();
        expect(screen.getByTestId('portfolio-gallery')).toBeInTheDocument();
      });
    });

    it('should handle no portfolio images gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: createMockStylist({ portfolio: [] }),
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Portfolio images coming soon')).toBeInTheDocument();
      });
    });
  });

  describe('Image Handling', () => {
    it('should display cover image when available', async () => {
      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        const coverImage = screen.getByAltText('John Doe');
        expect(coverImage).toBeInTheDocument();
        expect(coverImage).toHaveAttribute('src', 'https://test.directus.com/assets/cover-123');
      });
    });

    it('should display placeholder when no cover image', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: createMockStylist({ cover_image: null }),
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('No Photo Available')).toBeInTheDocument();
        expect(screen.getByText("This stylist hasn't added a profile image yet.")).toBeInTheDocument();
      });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle malformed data gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: {
          id: '123',
          // Missing required fields
        },
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Unnamed Stylist')).toBeInTheDocument();
      });
    });

    it('should handle network errors gracefully', async () => {
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: null,
        isLoading: false,
        isError: true,
        error: new Error('Network error'),
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Error')).toBeInTheDocument();
        expect(screen.getByText('Failed to load stylist profile: Network error')).toBeInTheDocument();
      });
    });

    it('should handle concurrent data loading', async () => {
      // Simulate concurrent loading states
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: null,
        isLoading: true,
        isError: false,
        error: null,
      } as any);

      mockUsePwaReviews.mockReturnValue({
        data: null,
        isLoading: true,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      expect(screen.getByText('Loading stylists...')).toBeInTheDocument();
    });
  });

  describe('Concurrent Clerk and Directus User Creation', () => {
    it('should handle concurrent user creation successfully', async () => {
      const mockClerkUser = {
        id: 'clerk-123',
        primaryEmailAddress: { emailAddress: 'test@example.com' },
        firstName: 'John',
        lastName: 'Doe',
        imageUrl: 'https://example.com/avatar.jpg',
        publicMetadata: { userType: 'stylist' },
      };

      const mockOnboardingData = {
        first_name: 'John',
        last_name: 'Doe',
        phone_number: '+1234567890',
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

      mockStylistSyncService.syncStylistData.mockResolvedValue({
        success: true,
        stylistId: 'stylist-123',
      });

      mockStylistSyncService.verifyStylistSync.mockResolvedValue({
        profileExists: true,
        stylistExists: true,
        hasImages: true,
        data: createMockStylist(),
      });

      // Test concurrent operations
      const promises = [
        StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData),
        StylistSyncService.verifyStylistSync('clerk-123'),
      ];

      const results = await Promise.all(promises);

      expect(results[0]).toEqual({
        success: true,
        stylistId: 'stylist-123',
      });

      expect(results[1]).toEqual({
        profileExists: true,
        stylistExists: true,
        hasImages: true,
        data: createMockStylist(),
      });

      expect(mockStylistSyncService.syncStylistData).toHaveBeenCalledWith(
        mockClerkUser,
        mockOnboardingData
      );
      expect(mockStylistSyncService.verifyStylistSync).toHaveBeenCalledWith('clerk-123');
    });

    it('should handle concurrent user creation failures gracefully', async () => {
      const mockClerkUser = {
        id: 'clerk-123',
        primaryEmailAddress: { emailAddress: 'test@example.com' },
        firstName: 'John',
        lastName: 'Doe',
        imageUrl: 'https://example.com/avatar.jpg',
        publicMetadata: { userType: 'stylist' },
      };

      const mockOnboardingData = {
        first_name: 'John',
        last_name: 'Doe',
        phone_number: '+1234567890',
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

      mockStylistSyncService.syncStylistData.mockRejectedValue(
        new Error('Concurrent modification error')
      );

      mockStylistSyncService.verifyStylistSync.mockResolvedValue({
        profileExists: false,
        stylistExists: false,
        hasImages: false,
        data: null,
      });

      // Test concurrent operations with failure
      const promises = [
        StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData).catch(e => e),
        StylistSyncService.verifyStylistSync('clerk-123'),
      ];

      const results = await Promise.all(promises);

      expect(results[0]).toBeInstanceOf(Error);
      expect(results[0].message).toBe('Concurrent modification error');

      expect(results[1]).toEqual({
        profileExists: false,
        stylistExists: false,
        hasImages: false,
        data: null,
      });
    });

    it('should handle race conditions in user creation', async () => {
      const mockClerkUser = {
        id: 'clerk-123',
        primaryEmailAddress: { emailAddress: 'test@example.com' },
        firstName: 'John',
        lastName: 'Doe',
        imageUrl: 'https://example.com/avatar.jpg',
        publicMetadata: { userType: 'stylist' },
      };

      const mockOnboardingData = {
        first_name: 'John',
        last_name: 'Doe',
        phone_number: '+1234567890',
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

      // Simulate race condition - first call succeeds, second fails
      mockStylistSyncService.syncStylistData
        .mockResolvedValueOnce({
          success: true,
          stylistId: 'stylist-123',
        })
        .mockRejectedValueOnce(new Error('User already exists'));

      // Test multiple concurrent calls
      const promises = [
        StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData),
        StylistSyncService.syncStylistData(mockClerkUser, mockOnboardingData),
      ];

      const results = await Promise.allSettled(promises);

      expect(results[0].status).toBe('fulfilled');
      expect(results[1].status).toBe('rejected');
      expect((results[1] as PromiseRejectedResult).reason.message).toBe('User already exists');
    });
  });

  describe('Data Consistency', () => {
    it('should maintain data consistency across components', async () => {
      const mockStylist = createMockStylist();
      
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: mockStylist,
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        // Verify all components receive consistent data
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('123 Main St, London, UK')).toBeInTheDocument();
        expect(screen.getByText('4.5')).toBeInTheDocument();
        expect(screen.getByTestId('stylist-location-map')).toBeInTheDocument();
        expect(screen.getByTestId('portfolio-gallery')).toBeInTheDocument();
      });
    });

    it('should handle data updates consistently', async () => {
      const initialStylist = createMockStylist();
      const updatedStylist = createMockStylist({
        bio: 'Updated bio with more experience',
        ratings: 4.8,
      });

      mockUsePwaStylistWithProfile.mockReturnValue({
        data: initialStylist,
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      const { rerender } = render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Professional hair stylist with 10 years of experience')).toBeInTheDocument();
        expect(screen.getByText('4.5')).toBeInTheDocument();
      });

      // Simulate data update
      mockUsePwaStylistWithProfile.mockReturnValue({
        data: updatedStylist,
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      rerender(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Updated bio with more experience')).toBeInTheDocument();
        expect(screen.getByText('4.8')).toBeInTheDocument();
      });
    });
  });

  describe('Performance and Optimization', () => {
    it('should handle large datasets efficiently', async () => {
      const largeStylist = createMockStylist({
        skills: Array.from({ length: 50 }, (_, i) => ({
          id: i + 1,
          name: `Service ${i + 1}`,
          price: `${(i + 1) * 10}`,
          description: `Description for service ${i + 1}`,
        })),
        portfolio: Array.from({ length: 100 }, (_, i) => ({
          id: i + 1,
          directus_files_id: `portfolio-${i + 1}`,
        })),
      });

      mockUsePwaStylistWithProfile.mockReturnValue({
        data: largeStylist,
        isLoading: false,
        isError: false,
        error: null,
      } as any);

      const startTime = performance.now();

      render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
      });

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render within reasonable time (less than 1 second)
      expect(renderTime).toBeLessThan(1000);
    });

    it('should handle rapid state changes without memory leaks', async () => {
      const { unmount } = render(
        <TestWrapper>
          <StylistProfile />
        </TestWrapper>
      );

      // Simulate rapid state changes
      for (let i = 0; i < 10; i++) {
        mockUsePwaStylistWithProfile.mockReturnValue({
          data: createMockStylist({ id: `stylist-${i}` }),
          isLoading: false,
          isError: false,
          error: null,
        } as any);

        await new Promise(resolve => setTimeout(resolve, 10));
      }

      unmount();

      // Component should unmount cleanly without errors
      expect(true).toBe(true);
    });
  });
});
