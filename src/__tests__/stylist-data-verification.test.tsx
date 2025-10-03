import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { StylistDataVerification } from '@/components/admin/StylistDataVerification';

// Mock Clerk
vi.mock('@clerk/clerk-react', () => ({
  useUser: vi.fn(),
  useClerk: vi.fn(),
}));

// Mock Directus client
vi.mock('@/lib/directus-client', () => ({
  default: {
    request: vi.fn(),
  },
}));

// Mock Directus blog utilities
vi.mock('@/lib/directus-blog', () => ({
  getDirectusAssetUrl: vi.fn((id) => `https://test.directus.com/assets/${id}`),
}));

// Mock React Router
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

describe('StylistDataVerification Component Tests', () => {
  const mockUseUser = vi.mocked(require('@clerk/clerk-react').useUser);
  const mockUseClerk = vi.mocked(require('@clerk/clerk-react').useClerk);
  const mockDirectusRequest = vi.mocked(require('@/lib/directus-client').default.request);

  const mockClerkUser = {
    id: 'clerk-123',
    primaryEmailAddress: { emailAddress: 'test@example.com' },
    firstName: 'John',
    lastName: 'Doe',
    imageUrl: 'https://example.com/avatar.jpg',
    publicMetadata: { 
      userType: 'stylist',
      directusProfileId: 'profile-123',
      directusStylistId: 'stylist-123',
    },
  };

  const mockDirectusProfiles = [
    {
      id: 'profile-123',
      clerk_user_id: 'clerk-123',
      first_name: 'John',
      last_name: 'Doe',
      email: 'test@example.com',
      phone_number: '+1234567890',
      user_type: 'stylist',
      avatar: 'avatar-123',
    },
  ];

  const mockDirectusStylists = [
    {
      id: 'stylist-123',
      profile: 'profile-123',
      business_name: 'John Doe Hair Studio',
      business_address: '123 Main St',
      business_phone: '+1234567890',
      business_email: 'test@example.com',
      location_address: '123 Main St',
      location_city: 'London',
      location_country: 'UK',
      location_latitude: '51.5074',
      location_longitude: '-0.1278',
      years_experience: '5-10 years',
      specialties: 'Hair Styling, Color Specialist',
      bio: 'Professional hair stylist with 10 years of experience',
      headline: 'Professional Hair Stylist',
      cover_image: 'cover-123',
      portfolio: [
        { directus_files_id: 'portfolio-1' },
        { directus_files_id: 'portfolio-2' },
      ],
      is_featured: true,
      ratings: 4.5,
    },
  ];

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

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockUseUser.mockReturnValue({
      user: mockClerkUser,
      isSignedIn: true,
    } as any);

    mockUseClerk.mockReturnValue({
      signOut: vi.fn(),
    } as any);

    mockDirectusRequest
      .mockResolvedValueOnce(mockDirectusProfiles) // Profiles query
      .mockResolvedValueOnce(mockDirectusStylists); // Stylists query
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Component Rendering', () => {
    it('should render verification dashboard for signed-in user', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Stylist Data Verification')).toBeInTheDocument();
        expect(screen.getByText('Your Data Status')).toBeInTheDocument();
        expect(screen.getByText('All Stylists in System')).toBeInTheDocument();
      });
    });

    it('should show access denied for non-signed-in user', () => {
      mockUseUser.mockReturnValue({
        user: null,
        isSignedIn: false,
      } as any);

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText('You must be signed in to view this page.')).toBeInTheDocument();
      expect(screen.getByText('Sign In')).toBeInTheDocument();
    });
  });

  describe('Data Status Display', () => {
    it('should display user data status correctly', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Directus Profile: profile-123')).toBeInTheDocument();
        expect(screen.getByText('Directus Stylist Record: stylist-123')).toBeInTheDocument();
        expect(screen.getByText('Clerk User Type: stylist')).toBeInTheDocument();
        expect(screen.getByText('Clerk Directus Profile ID: profile-123')).toBeInTheDocument();
        expect(screen.getByText('Clerk Directus Stylist ID: stylist-123')).toBeInTheDocument();
      });
    });

    it('should display profile details correctly', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Profile Details')).toBeInTheDocument();
        expect(screen.getByText('Name: John Doe')).toBeInTheDocument();
        expect(screen.getByText('Email: test@example.com')).toBeInTheDocument();
        expect(screen.getByText('Phone: +1234567890')).toBeInTheDocument();
        expect(screen.getByText('Avatar: Uploaded')).toBeInTheDocument();
      });
    });

    it('should display stylist details correctly', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Stylist Details')).toBeInTheDocument();
        expect(screen.getByText('Business Name: John Doe Hair Studio')).toBeInTheDocument();
        expect(screen.getByText('Location Address: 123 Main St')).toBeInTheDocument();
        expect(screen.getByText('Coordinates: 51.5074, -0.1278')).toBeInTheDocument();
        expect(screen.getByText('Experience: 5-10 years')).toBeInTheDocument();
        expect(screen.getByText('Specialties: Hair Styling, Color Specialist')).toBeInTheDocument();
        expect(screen.getByText('Bio: Present')).toBeInTheDocument();
        expect(screen.getByText('Cover Image: Uploaded')).toBeInTheDocument();
        expect(screen.getByText('Portfolio Images (2)')).toBeInTheDocument();
      });
    });

    it('should handle missing data gracefully', async () => {
      mockUseUser.mockReturnValue({
        user: {
          ...mockClerkUser,
          publicMetadata: {},
        },
        isSignedIn: true,
      } as any);

      mockDirectusRequest
        .mockResolvedValueOnce([]) // No profiles
        .mockResolvedValueOnce([]); // No stylists

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Directus Profile: Not Found')).toBeInTheDocument();
        expect(screen.getByText('Directus Stylist Record: Not Found')).toBeInTheDocument();
        expect(screen.getByText('Clerk User Type: Not Set')).toBeInTheDocument();
        expect(screen.getByText('Clerk Directus Profile ID: Not Set')).toBeInTheDocument();
        expect(screen.getByText('Clerk Directus Stylist ID: Not Set')).toBeInTheDocument();
      });
    });
  });

  describe('All Stylists Display', () => {
    it('should display all stylists in system', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('John Doe Hair Studio')).toBeInTheDocument();
        expect(screen.getByText('Profile ID: profile-123')).toBeInTheDocument();
        expect(screen.getByText('Stylist ID: stylist-123')).toBeInTheDocument();
        expect(screen.getByText('Linked to You')).toBeInTheDocument();
        expect(screen.getByText('Rating: 4.5')).toBeInTheDocument();
      });
    });

    it('should display stylist status indicators correctly', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Profile Record Exists')).toBeInTheDocument();
        expect(screen.getByText('Business Name Set')).toBeInTheDocument();
        expect(screen.getByText('Location Address Set')).toBeInTheDocument();
        expect(screen.getByText('Coordinates Set')).toBeInTheDocument();
        expect(screen.getByText('Experience Set')).toBeInTheDocument();
        expect(screen.getByText('Specialties Set')).toBeInTheDocument();
        expect(screen.getByText('Bio Set')).toBeInTheDocument();
        expect(screen.getByText('Cover Image Uploaded')).toBeInTheDocument();
        expect(screen.getByText('Portfolio Images (2)')).toBeInTheDocument();
      });
    });

    it('should handle multiple stylists correctly', async () => {
      const multipleStylists = [
        ...mockDirectusStylists,
        {
          id: 'stylist-456',
          profile: 'profile-456',
          business_name: 'Jane Smith Salon',
          business_address: '456 Oak St',
          business_phone: '+9876543210',
          business_email: 'jane@example.com',
          location_address: '456 Oak St',
          location_city: 'Paris',
          location_country: 'France',
          location_latitude: '48.8566',
          location_longitude: '2.3522',
          years_experience: '3-5 years',
          specialties: 'Hair Color, Highlights',
          bio: 'Color specialist with 5 years of experience',
          headline: 'Color Specialist',
          cover_image: 'cover-456',
          portfolio: [
            { directus_files_id: 'portfolio-3' },
          ],
          is_featured: false,
          ratings: 4.2,
        },
      ];

      mockDirectusRequest
        .mockResolvedValueOnce(mockDirectusProfiles)
        .mockResolvedValueOnce(multipleStylists);

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('John Doe Hair Studio')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith Salon')).toBeInTheDocument();
        expect(screen.getByText('Linked to You')).toBeInTheDocument();
        expect(screen.getByText('Not Linked')).toBeInTheDocument();
      });
    });

    it('should handle no stylists gracefully', async () => {
      mockDirectusRequest
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('No stylist data found in Directus.')).toBeInTheDocument();
      });
    });
  });

  describe('Image Display', () => {
    it('should display stylist images correctly', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        const avatarImages = screen.getAllByAltText('Avatar');
        const coverImages = screen.getAllByAltText('Cover');
        const portfolioImages = screen.getAllByAltText(/Portfolio/);

        expect(avatarImages).toHaveLength(1);
        expect(coverImages).toHaveLength(1);
        expect(portfolioImages).toHaveLength(2);
      });
    });

    it('should handle missing images gracefully', async () => {
      const stylistWithoutImages = {
        ...mockDirectusStylists[0],
        cover_image: null,
        portfolio: [],
      };

      mockDirectusRequest
        .mockResolvedValueOnce(mockDirectusProfiles)
        .mockResolvedValueOnce([stylistWithoutImages]);

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByAltText('Cover')).not.toBeInTheDocument();
        expect(screen.queryByAltText(/Portfolio/)).not.toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle Directus connection errors', async () => {
      mockDirectusRequest.mockRejectedValue(new Error('Directus connection failed'));

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Error fetching data:')).toBeInTheDocument();
        expect(screen.getByText('Directus connection failed')).toBeInTheDocument();
      });
    });

    it('should handle partial data loading errors', async () => {
      mockDirectusRequest
        .mockResolvedValueOnce(mockDirectusProfiles) // Profiles succeed
        .mockRejectedValueOnce(new Error('Stylists query failed')); // Stylists fail

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Error fetching data:')).toBeInTheDocument();
        expect(screen.getByText('Stylists query failed')).toBeInTheDocument();
      });
    });

    it('should handle loading states correctly', async () => {
      mockDirectusRequest
        .mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      expect(screen.getByText('Loading your data...')).toBeInTheDocument();
      expect(screen.getByText('Loading all stylist data...')).toBeInTheDocument();
    });
  });

  describe('Data Validation', () => {
    it('should validate data completeness', async () => {
      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        // Check that all required fields are present
        expect(screen.getByText('Profile Record Exists')).toBeInTheDocument();
        expect(screen.getByText('Business Name Set')).toBeInTheDocument();
        expect(screen.getByText('Location Address Set')).toBeInTheDocument();
        expect(screen.getByText('Coordinates Set')).toBeInTheDocument();
        expect(screen.getByText('Experience Set')).toBeInTheDocument();
        expect(screen.getByText('Specialties Set')).toBeInTheDocument();
        expect(screen.getByText('Bio Set')).toBeInTheDocument();
        expect(screen.getByText('Cover Image Uploaded')).toBeInTheDocument();
        expect(screen.getByText('Portfolio Images (2)')).toBeInTheDocument();
      });
    });

    it('should identify missing data fields', async () => {
      const incompleteStylist = {
        ...mockDirectusStylists[0],
        business_name: null,
        location_address: null,
        location_latitude: null,
        location_longitude: null,
        years_experience: null,
        specialties: null,
        bio: null,
        cover_image: null,
        portfolio: [],
      };

      mockDirectusRequest
        .mockResolvedValueOnce(mockDirectusProfiles)
        .mockResolvedValueOnce([incompleteStylist]);

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Business Name Set')).toBeInTheDocument();
        expect(screen.getByText('Location Address Set')).toBeInTheDocument();
        expect(screen.getByText('Coordinates Set')).toBeInTheDocument();
        expect(screen.getByText('Experience Set')).toBeInTheDocument();
        expect(screen.getByText('Specialties Set')).toBeInTheDocument();
        expect(screen.getByText('Bio Set')).toBeInTheDocument();
        expect(screen.getByText('Cover Image Uploaded')).toBeInTheDocument();
        expect(screen.getByText('Portfolio Images (0)')).toBeInTheDocument();
      });
    });
  });

  describe('Performance', () => {
    it('should handle large datasets efficiently', async () => {
      const largeStylistList = Array.from({ length: 100 }, (_, i) => ({
        id: `stylist-${i}`,
        profile: `profile-${i}`,
        business_name: `Stylist ${i}`,
        business_address: `${i} Main St`,
        business_phone: `+123456789${i}`,
        business_email: `stylist${i}@example.com`,
        location_address: `${i} Main St`,
        location_city: 'London',
        location_country: 'UK',
        location_latitude: '51.5074',
        location_longitude: '-0.1278',
        years_experience: '5-10 years',
        specialties: 'Hair Styling',
        bio: 'Professional hair stylist',
        headline: 'Hair Stylist',
        cover_image: `cover-${i}`,
        portfolio: [{ directus_files_id: `portfolio-${i}` }],
        is_featured: i % 10 === 0,
        ratings: 4.0 + (i % 5) * 0.1,
      }));

      mockDirectusRequest
        .mockResolvedValueOnce(mockDirectusProfiles)
        .mockResolvedValueOnce(largeStylistList);

      const startTime = performance.now();

      render(
        <TestWrapper>
          <StylistDataVerification />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Stylist 0')).toBeInTheDocument();
        expect(screen.getByText('Stylist 99')).toBeInTheDocument();
      });

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render within reasonable time (less than 2 seconds)
      expect(renderTime).toBeLessThan(2000);
    });
  });
});
