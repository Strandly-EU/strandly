import React, { useState, useEffect, useMemo } from 'react';
import { StylistCard } from '@/components/ui/stylist-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, MapPin, Star, Clock, Euro } from 'lucide-react';
import { unifiedDirectusApi, StylistProfile, UserProfile, StylistService } from '@/lib/unified-directus-api';
import { getDirectusAssetUrl } from '@/lib/directus';

interface UnifiedStylist {
  id: string;
  name: string;
  location?: string;
  rating?: number;
  image?: string;
  isTopRated: boolean;
  isFavorite: boolean;
  bio?: string;
  specialties?: string[];
  services: StylistService[];
  experience?: string;
  priceRange?: string;
  tags?: string[];
  distance?: number;
  distanceText?: string;
  availability?: {
    [key: string]: { start: string; end: string; } | 'closed';
  };
  social_whatsapp?: string;
  social_instagram?: string;
  social_facebook?: string;
  social_website?: string;
  booking_url?: string;
}

interface UnifiedStylistGridProps {
  columns?: number;
  query?: string;
  location?: string;
  selectedServices?: string[];
  priceRange?: { min: number; max: number };
  sortBy?: string;
  onSortChange?: (sortBy: string) => void;
}

export const UnifiedStylistGrid: React.FC<UnifiedStylistGridProps> = ({
  columns = 3,
  query = '',
  location = '',
  selectedServices = [],
  priceRange,
  sortBy = 'rating',
  onSortChange
}) => {
  const [stylists, setStylists] = useState<UnifiedStylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(query);
  const [searchLocation, setSearchLocation] = useState(location);

  // Fetch stylists using unified API
  useEffect(() => {
    const fetchStylists = async () => {
      try {
        setLoading(true);
        setError(null);

        const filters = {
          location: searchLocation,
          services: selectedServices,
          rating: priceRange?.min ? Math.floor(priceRange.min) : undefined,
          limit: 50,
          offset: 0
        };

        const response = await unifiedDirectusApi.searchStylists(filters);
        
        // Transform data to match StylistCard interface
        const transformedStylists: UnifiedStylist[] = response.map((stylist: any) => {
          const userProfile = stylist.user_profile;
          const services = stylist.services || [];
          
          // Calculate price range from services
          const servicePrices = services.map((svc: StylistService) => svc.price).filter(price => price > 0);
          const minPrice = servicePrices.length > 0 ? Math.min(...servicePrices) : 0;
          const maxPrice = servicePrices.length > 0 ? Math.max(...servicePrices) : 0;
          const priceRange = minPrice > 0 && maxPrice > 0 ?
            (minPrice === maxPrice ? `€${minPrice}` : `€${minPrice}-${maxPrice}`) :
            undefined;

          // Create location string
          const locationParts = [
            userProfile.location_address,
            userProfile.location_city,
            userProfile.location_country
          ].filter(Boolean);
          const location = locationParts.length > 0 ? locationParts.join(', ') : undefined;

          // Get profile image
          const profileImage = userProfile.profile_picture ? 
            getDirectusAssetUrl(userProfile.profile_picture) : 
            (userProfile.cover_image ? getDirectusAssetUrl(userProfile.cover_image) : undefined);

          // Create tags from badges and services
          const tags = [
            ...(stylist.badges || []),
            ...services.map((svc: StylistService) => svc.service_name)
          ];

          return {
            id: stylist.id,
            name: `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim() || 'Stylist',
            location,
            rating: stylist.ratings,
            image: profileImage,
            isTopRated: stylist.ratings >= 4.5,
            isFavorite: false,
            bio: userProfile.bio,
            specialties: stylist.badges || [],
            services: services,
            experience: stylist.badges?.find((badge: string) => badge.toLowerCase().includes('year')) ||
                      (stylist.badges?.length > 0 ? `${stylist.badges.length}+ years experience` : undefined),
            priceRange,
            tags,
            availability: stylist.availability,
            social_whatsapp: userProfile.social_whatsapp,
            social_instagram: userProfile.social_instagram,
            social_facebook: userProfile.social_facebook,
            social_website: userProfile.social_website,
            booking_url: stylist.booking_url
          };
        });

        setStylists(transformedStylists);
      } catch (err) {
        console.error('Error fetching stylists:', err);
        setError('Failed to load stylists. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchStylists();
  }, [searchLocation, selectedServices, priceRange]);

  // Filter and sort stylists
  const filteredAndSortedStylists = useMemo(() => {
    let filtered = stylists;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(stylist => 
        stylist.name.toLowerCase().includes(query) ||
        stylist.bio?.toLowerCase().includes(query) ||
        stylist.specialties?.some(specialty => specialty.toLowerCase().includes(query)) ||
        stylist.services.some(service => service.service_name.toLowerCase().includes(query))
      );
    }

    // Filter by services
    if (selectedServices.length > 0) {
      filtered = filtered.filter(stylist =>
        stylist.services.some(service =>
          selectedServices.some(selectedService =>
            service.service_name.toLowerCase().includes(selectedService.toLowerCase())
          )
        )
      );
    }

    // Filter by price range
    if (priceRange) {
      filtered = filtered.filter(stylist => {
        const servicePrices = stylist.services.map(svc => svc.price).filter(price => price > 0);
        if (servicePrices.length === 0) return true;
        
        const minPrice = Math.min(...servicePrices);
        const maxPrice = Math.max(...servicePrices);
        
        return minPrice >= priceRange.min && maxPrice <= priceRange.max;
      });
    }

    // Sort stylists
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        case 'price':
          const aMinPrice = Math.min(...a.services.map(s => s.price).filter(p => p > 0));
          const bMinPrice = Math.min(...b.services.map(s => s.price).filter(p => p > 0));
          return aMinPrice - bMinPrice;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'distance':
          return (a.distance || 0) - (b.distance || 0);
        default:
          return 0;
      }
    });

    return filtered;
  }, [stylists, searchQuery, selectedServices, priceRange, sortBy]);

  // Handle sort change
  const handleSortChange = (newSortBy: string) => {
    if (onSortChange) {
      onSortChange(newSortBy);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        <span className="ml-2 text-gray-600">Loading stylists...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search stylists, services, or specialties..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="flex-1">
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Location (city, country)..."
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Select value={sortBy} onValueChange={handleSortChange}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="rating">Highest Rated</SelectItem>
            <SelectItem value="price">Price (Low to High)</SelectItem>
            <SelectItem value="name">Name (A-Z)</SelectItem>
            <SelectItem value="distance">Distance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-gray-600">
          {filteredAndSortedStylists.length} stylist{filteredAndSortedStylists.length !== 1 ? 's' : ''} found
        </p>
        
        {selectedServices.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedServices.map(service => (
              <Badge key={service} variant="secondary">
                {service}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Stylist Grid */}
      {filteredAndSortedStylists.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No stylists found</h3>
          <p className="text-gray-600 mb-4">
            Try adjusting your search criteria or location.
          </p>
          <Button 
            variant="outline" 
            onClick={() => {
              setSearchQuery('');
              setSearchLocation('');
            }}
          >
            Clear Filters
          </Button>
        </div>
      ) : (
        <div 
          className="grid gap-6"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`
          }}
        >
          {filteredAndSortedStylists.map((stylist) => (
            <StylistCard
              key={stylist.id}
              stylist={stylist}
              onBookNow={() => {
                // Handle booking
                console.log('Book now for stylist:', stylist.id);
              }}
              onToggleFavorite={() => {
                // Handle favorite toggle
                console.log('Toggle favorite for stylist:', stylist.id);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default UnifiedStylistGrid;
