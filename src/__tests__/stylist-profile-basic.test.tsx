import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock all external dependencies
vi.mock('@clerk/clerk-react', () => ({
  useUser: () => ({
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
  }),
}));

vi.mock('@/hooks/use-directus', () => ({
  usePwaStylistWithProfile: () => ({
    data: {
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
    },
    isLoading: false,
    isError: false,
    error: null,
  }),
  usePwaReviews: () => ({
    data: [
      {
        id: '1',
        rating: 5,
        comment: 'Amazing service!',
        customer_name: 'Jane Smith',
        service_name: 'Hair Cut',
        created_at: '2023-01-01T00:00:00Z',
        is_featured: true,
      },
      {
        id: '2',
        rating: 4,
        comment: 'Great experience',
        customer_name: 'Bob Johnson',
        service_name: 'Hair Color',
        created_at: '2023-01-02T00:00:00Z',
        is_featured: false,
      },
    ],
    isLoading: false,
    isError: false,
    error: null,
  }),
}));

vi.mock('@/lib/directus-blog', () => ({
  getDirectusAssetUrl: (id: string) => `https://test.directus.com/assets/${id}`,
}));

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

vi.mock('@/components/stylist-profile/StylistServices', () => ({
  StylistServices: ({ stylistId }: { stylistId: string }) => (
    <div data-testid="stylist-services">
      <h3>Services</h3>
      <div>Hair Cut - €50</div>
      <div>Hair Color - €80</div>
    </div>
  ),
}));

vi.mock('@/components/stylist-profile/StylistReviews', () => ({
  StylistReviews: ({ stylistId }: { stylistId: string }) => (
    <div data-testid="stylist-reviews">
      <h3>Reviews</h3>
      <div>Amazing service!</div>
      <div>Great experience</div>
    </div>
  ),
}));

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

describe('StylistProfile Basic Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render stylist profile with all sections', async () => {
    // Dynamic import to avoid module resolution issues
    const { default: StylistProfile } = await import('@/pages/StylistProfile');
    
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

  it('should display stylist information correctly', async () => {
    const { default: StylistProfile } = await import('@/pages/StylistProfile');
    
    render(
      <TestWrapper>
        <StylistProfile />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('123 Main St, London, UK')).toBeInTheDocument();
      expect(screen.getByText('4.5')).toBeInTheDocument();
    });
  });

  it('should display services correctly', async () => {
    const { default: StylistProfile } = await import('@/pages/StylistProfile');
    
    render(
      <TestWrapper>
        <StylistProfile />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Services')).toBeInTheDocument();
      expect(screen.getByText('Hair Cut')).toBeInTheDocument();
      expect(screen.getByText('Hair Color')).toBeInTheDocument();
      expect(screen.getByText('€50')).toBeInTheDocument();
      expect(screen.getByText('€80')).toBeInTheDocument();
    });
  });

  it('should display reviews correctly', async () => {
    const { default: StylistProfile } = await import('@/pages/StylistProfile');
    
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

  it('should display contact information correctly', async () => {
    const { default: StylistProfile } = await import('@/pages/StylistProfile');
    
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

  it('should display business hours correctly', async () => {
    const { default: StylistProfile } = await import('@/pages/StylistProfile');
    
    render(
      <TestWrapper>
        <StylistProfile />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Business Hours')).toBeInTheDocument();
      expect(screen.getByText('Mon')).toBeInTheDocument();
      expect(screen.getAllByText('09:00 – 17:00')).toHaveLength(4); // Multiple days with same hours
      expect(screen.getByText('Wed')).toBeInTheDocument();
      expect(screen.getAllByText('Closed')).toHaveLength(2); // Multiple days closed
    });
  });

  it('should display portfolio correctly', async () => {
    const { default: StylistProfile } = await import('@/pages/StylistProfile');
    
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
});
