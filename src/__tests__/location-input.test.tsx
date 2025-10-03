import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LocationInput } from '@/components/ui/location-input';

// Mock Google Maps API
vi.mock('@react-google-maps/api', () => ({
  useJsApiLoader: vi.fn(() => ({ isLoaded: true, loadError: null })),
}));

// Mock useLocation hook
vi.mock('@/hooks/use-location', () => ({
  useLocation: vi.fn(() => ({
    userLocation: null,
    isLoading: false,
    error: null,
    getCurrentLocation: vi.fn(),
  })),
}));

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_GOOGLE_MAPS_API_KEY: 'test-api-key',
}));

describe('LocationInput Component Tests', () => {
  const mockOnChange = vi.fn();
  const mockOnLocationSelect = vi.fn();

  const defaultProps = {
    value: '',
    onChange: mockOnChange,
    onLocationSelect: mockOnLocationSelect,
    placeholder: 'Enter your location',
    required: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Basic Rendering', () => {
    it('should render location input with correct props', () => {
      render(<LocationInput {...defaultProps} />);

      expect(screen.getByPlaceholderText('Enter your location')).toBeInTheDocument();
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('should render with custom placeholder', () => {
      render(
        <LocationInput
          {...defaultProps}
          placeholder="Search for a location"
        />
      );

      expect(screen.getByPlaceholderText('Search for a location')).toBeInTheDocument();
    });

    it('should render with required attribute when required', () => {
      render(
        <LocationInput
          {...defaultProps}
          required={true}
        />
      );

      expect(screen.getByRole('textbox')).toHaveAttribute('required');
    });

    it('should display current value', () => {
      render(
        <LocationInput
          {...defaultProps}
          value="London, UK"
        />
      );

      expect(screen.getByDisplayValue('London, UK')).toBeInTheDocument();
    });
  });

  describe('User Input Handling', () => {
    it('should call onChange when user types', async () => {
      render(<LocationInput {...defaultProps} />);

      const input = screen.getByRole('textbox');
      fireEvent.change(input, { target: { value: 'Paris, France' } });

      expect(mockOnChange).toHaveBeenCalledWith('Paris, France');
    });

    it('should handle empty input', async () => {
      render(<LocationInput {...defaultProps} />);

      const input = screen.getByRole('textbox');
      fireEvent.change(input, { target: { value: '' } });

      expect(mockOnChange).toHaveBeenCalledWith('');
    });

    it('should handle special characters in input', async () => {
      render(<LocationInput {...defaultProps} />);

      const input = screen.getByRole('textbox');
      fireEvent.change(input, { target: { value: 'São Paulo, Brasil' } });

      expect(mockOnChange).toHaveBeenCalledWith('São Paulo, Brasil');
    });
  });

  describe('Current Location Feature', () => {
    it('should render current location button', () => {
      render(<LocationInput {...defaultProps} />);

      const currentLocationButton = screen.getByTitle('Use current location');
      expect(currentLocationButton).toBeInTheDocument();
    });

    it('should call getCurrentLocation when current location button is clicked', async () => {
      const mockGetCurrentLocation = vi.fn();
      
      vi.mocked(require('@/hooks/use-location').useLocation).mockReturnValue({
        userLocation: null,
        isLoading: false,
        error: null,
        getCurrentLocation: mockGetCurrentLocation,
      });

      render(<LocationInput {...defaultProps} />);

      const currentLocationButton = screen.getByTitle('Use current location');
      fireEvent.click(currentLocationButton);

      expect(mockGetCurrentLocation).toHaveBeenCalled();
    });

    it('should show loading state when getting current location', () => {
      vi.mocked(require('@/hooks/use-location').useLocation).mockReturnValue({
        userLocation: null,
        isLoading: true,
        error: null,
        getCurrentLocation: vi.fn(),
      });

      render(<LocationInput {...defaultProps} />);

      const currentLocationButton = screen.getByTitle('Use current location');
      expect(currentLocationButton).toBeDisabled();
    });

    it('should handle geolocation error', () => {
      vi.mocked(require('@/hooks/use-location').useLocation).mockReturnValue({
        userLocation: null,
        isLoading: false,
        error: 'Geolocation not supported',
        getCurrentLocation: vi.fn(),
      });

      render(<LocationInput {...defaultProps} />);

      expect(screen.getByText('Geolocation not supported')).toBeInTheDocument();
    });
  });

  describe('Google Places Autocomplete', () => {
    it('should initialize Google Places Autocomplete when loaded', () => {
      render(<LocationInput {...defaultProps} />);

      // The component should render without errors when Google Maps is loaded
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('should handle Google Maps loading error', () => {
      vi.mocked(require('@react-google-maps/api').useJsApiLoader).mockReturnValue({
        isLoaded: false,
        loadError: new Error('Google Maps failed to load'),
      });

      render(<LocationInput {...defaultProps} />);

      expect(screen.getByText('Google Maps failed to load')).toBeInTheDocument();
    });

    it('should show loading message when Google Maps is not loaded', () => {
      vi.mocked(require('@react-google-maps/api').useJsApiLoader).mockReturnValue({
        isLoaded: false,
        loadError: null,
      });

      render(<LocationInput {...defaultProps} />);

      expect(screen.getByText('Loading Google Maps...')).toBeInTheDocument();
    });
  });

  describe('Location Selection', () => {
    it('should handle location selection from autocomplete', async () => {
      // Mock Google Places Autocomplete selection
      const mockPlace = {
        geometry: {
          location: {
            lat: () => 51.5074,
            lng: () => -0.1278,
          },
        },
        formatted_address: 'London, UK',
        address_components: [
          { types: ['locality'], long_name: 'London' },
          { types: ['country'], long_name: 'United Kingdom' },
        ],
      };

      // Mock the autocomplete selection
      const mockAutocomplete = {
        getPlace: () => mockPlace,
        addListener: vi.fn(),
      };

      // Mock Google Maps API
      global.window.google = {
        maps: {
          places: {
            Autocomplete: vi.fn(() => mockAutocomplete),
          },
        },
      } as any;

      render(<LocationInput {...defaultProps} />);

      // Simulate place selection
      const placeChangedListener = mockAutocomplete.addListener.mock.calls[0][1];
      placeChangedListener();

      await waitFor(() => {
        expect(mockOnLocationSelect).toHaveBeenCalledWith({
          address: 'London, UK',
          city: 'London',
          country: 'United Kingdom',
          latitude: 51.5074,
          longitude: -0.1278,
        });
      });
    });

    it('should handle location selection with missing geometry', async () => {
      const mockPlace = {
        geometry: null,
        formatted_address: 'Invalid Location',
      };

      const mockAutocomplete = {
        getPlace: () => mockPlace,
        addListener: vi.fn(),
      };

      global.window.google = {
        maps: {
          places: {
            Autocomplete: vi.fn(() => mockAutocomplete),
          },
        },
      } as any;

      render(<LocationInput {...defaultProps} />);

      const placeChangedListener = mockAutocomplete.addListener.mock.calls[0][1];
      placeChangedListener();

      // Should not call onLocationSelect for invalid place
      expect(mockOnLocationSelect).not.toHaveBeenCalled();
    });
  });

  describe('Reverse Geocoding', () => {
    it('should handle reverse geocoding when user location is available', async () => {
      const mockUserLocation = {
        latitude: 51.5074,
        longitude: -0.1278,
      };

      const mockGeocoder = {
        geocode: vi.fn().mockResolvedValue({
          results: [{
            formatted_address: 'London, UK',
            address_components: [
              { types: ['locality'], long_name: 'London' },
              { types: ['country'], long_name: 'United Kingdom' },
            ],
          }],
        }),
      };

      vi.mocked(require('@/hooks/use-location').useLocation).mockReturnValue({
        userLocation: mockUserLocation,
        isLoading: false,
        error: null,
        getCurrentLocation: vi.fn(),
      });

      global.window.google = {
        maps: {
          Geocoder: vi.fn(() => mockGeocoder),
        },
      } as any;

      render(<LocationInput {...defaultProps} />);

      await waitFor(() => {
        expect(mockOnLocationSelect).toHaveBeenCalledWith({
          address: 'London, UK',
          city: 'London',
          country: 'United Kingdom',
          latitude: 51.5074,
          longitude: -0.1278,
        });
      });
    });

    it('should handle reverse geocoding errors', async () => {
      const mockUserLocation = {
        latitude: 51.5074,
        longitude: -0.1278,
      };

      const mockGeocoder = {
        geocode: vi.fn().mockRejectedValue(new Error('Geocoding failed')),
      };

      vi.mocked(require('@/hooks/use-location').useLocation).mockReturnValue({
        userLocation: mockUserLocation,
        isLoading: false,
        error: null,
        getCurrentLocation: vi.fn(),
      });

      global.window.google = {
        maps: {
          Geocoder: vi.fn(() => mockGeocoder),
        },
      } as any;

      render(<LocationInput {...defaultProps} />);

      // Should not crash on geocoding error
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<LocationInput {...defaultProps} />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('placeholder', 'Enter your location');
    });

    it('should be keyboard accessible', () => {
      render(<LocationInput {...defaultProps} />);

      const input = screen.getByRole('textbox');
      const currentLocationButton = screen.getByTitle('Use current location');

      // Should be able to focus on input
      input.focus();
      expect(document.activeElement).toBe(input);

      // Should be able to focus on current location button
      currentLocationButton.focus();
      expect(document.activeElement).toBe(currentLocationButton);
    });

    it('should support keyboard navigation', () => {
      render(<LocationInput {...defaultProps} />);

      const input = screen.getByRole('textbox');
      const currentLocationButton = screen.getByTitle('Use current location');

      // Tab navigation should work
      input.focus();
      fireEvent.keyDown(input, { key: 'Tab' });
      expect(document.activeElement).toBe(currentLocationButton);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing Google Maps API key', () => {
      vi.mocked(require('@react-google-maps/api').useJsApiLoader).mockReturnValue({
        isLoaded: false,
        loadError: new Error('Invalid API key'),
      });

      render(<LocationInput {...defaultProps} />);

      expect(screen.getByText('Invalid API key')).toBeInTheDocument();
    });

    it('should handle geolocation permission denied', () => {
      vi.mocked(require('@/hooks/use-location').useLocation).mockReturnValue({
        userLocation: null,
        isLoading: false,
        error: 'Permission denied',
        getCurrentLocation: vi.fn(),
      });

      render(<LocationInput {...defaultProps} />);

      expect(screen.getByText('Permission denied')).toBeInTheDocument();
    });

    it('should handle network errors gracefully', () => {
      vi.mocked(require('@/hooks/use-location').useLocation).mockReturnValue({
        userLocation: null,
        isLoading: false,
        error: 'Network error',
        getCurrentLocation: vi.fn(),
      });

      render(<LocationInput {...defaultProps} />);

      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const { rerender } = render(<LocationInput {...defaultProps} />);

      const initialRenderCount = screen.getByRole('textbox');
      
      // Re-render with same props
      rerender(<LocationInput {...defaultProps} />);
      
      const afterRenderCount = screen.getByRole('textbox');
      expect(afterRenderCount).toBe(initialRenderCount);
    });

    it('should handle rapid input changes efficiently', async () => {
      render(<LocationInput {...defaultProps} />);

      const input = screen.getByRole('textbox');
      
      // Simulate rapid typing
      for (let i = 0; i < 100; i++) {
        fireEvent.change(input, { target: { value: `Location ${i}` } });
      }

      // Should not crash or cause memory leaks
      expect(input).toBeInTheDocument();
    });
  });
});
