import { logger } from '@/utils/logger';

import React, { useState, useEffect } from 'react';
import { HeaderSimple } from '@/components/layout/HeaderSimple';
import { Footer } from '@/components/layout/Footer';
import { SearchFilters } from '@/components/search/SearchFilters';
import { UnifiedStylistGrid } from '@/components/search/UnifiedStylistGrid';
import { Button } from '@/components/ui/button';
import { Grid, Map, Filter, Search as SearchIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';

type PriceRange = [number, number];

const UnifiedSearch: React.FC = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [location, setLocation] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<PriceRange | undefined>(undefined);
  const [sortBy, setSortBy] = useState('rating');

  // Load search parameters from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('q') || '';
    const location = urlParams.get('location') || '';
    const services = urlParams.get('services')?.split(',').filter(Boolean) || [];
    const minPrice = urlParams.get('minPrice');
    const maxPrice = urlParams.get('maxPrice');
    
    setSearchQuery(query);
    setSearchLocation(location);
    setSelectedServices(services);
    
    if (minPrice && maxPrice) {
      setPriceRange([parseInt(minPrice), parseInt(maxPrice)]);
    }
  }, []);

  // Update URL when search parameters change
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('q', searchQuery);
    url.searchParams.set('location', searchLocation);
    url.searchParams.set('services', selectedServices.join(','));
    
    if (priceRange) {
      url.searchParams.set('minPrice', priceRange[0].toString());
      url.searchParams.set('maxPrice', priceRange[1].toString());
    } else {
      url.searchParams.delete('minPrice');
      url.searchParams.delete('maxPrice');
    }
    
    window.history.replaceState({}, '', url.toString());
  }, [searchQuery, searchLocation, selectedServices, priceRange]);

  // Removed unused functions

  // const handleSortChange = (newSortBy: string) => {
  //   setSortBy(newSortBy);
  // };

  const clearFilters = () => {
    setSearchQuery('');
    setSearchLocation('');
    setLocation('');
    setSelectedServices([]);
    setPriceRange(undefined);
    setSortBy('rating');
  };

  const handleApplyFilters = () => {
    // Apply filters logic here
    logger.debug('Applying filters...');
  };

  const handleClearFilters = () => {
    clearFilters();
  };

  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      
      <main className="container mx-auto px-4 py-8">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-display font-bold text-foreground mb-4">
            Find Your Perfect Stylist
          </h1>
          <p className="text-lg text-muted-foreground mb-6">
            Discover professional Afro hair stylists in your area
          </p>
          
          {/* Quick Search Bar */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search stylists, services, or specialties..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12 text-lg"
                />
              </div>
            </div>
            
            <div className="flex-1">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Location (city, country)..."
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  className="pl-10 h-12 text-lg"
                />
              </div>
            </div>
          </div>

          {/* Filter and View Controls */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex gap-2">
              <Button
                variant={showFilters ? "default" : "outline"}
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filters
              </Button>
              
              {(selectedServices.length > 0 || priceRange) && (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="text-sm"
                >
                  Clear Filters
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              {/* <Button
                variant={viewMode === 'grid' ? "default" : "outline"}
                onClick={() => setViewMode('grid')}
                className="flex items-center gap-2"
              >
                <Grid className="h-4 w-4" />
                Grid
              </Button>
              <Button
                variant={viewMode === 'map' ? "default" : "outline"}
                onClick={() => setViewMode('map')}
                className="flex items-center gap-2"
              >
                <Map className="h-4 w-4" />
                Map
              </Button> */}
            </div>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="mb-8 p-6 bg-card rounded-lg border">
            <SearchFilters
              location={location}
              setLocation={setLocation}
              selectedServices={selectedServices}
              priceRange={priceRange || [0, 1000]}
              setSelectedServices={setSelectedServices}
              setPriceRange={setPriceRange}
              onApplyFilters={handleApplyFilters}
              onClearFilters={handleClearFilters}
            />
          </div>
        )}

        {/* Results */}
        <div className="relative">
          {/* Grid View */}
          <div className={`
            transition-all duration-300 ease-in-out
            ${viewMode === "grid" 
              ? "opacity-100 transform translate-x-0" 
              : "opacity-0 transform translate-x-4 pointer-events-none absolute inset-0"
            }
          `}>
            <UnifiedStylistGrid 
              columns={showFilters ? 3 : 4} 
              query={searchQuery} 
              location={searchLocation}
              selectedServices={selectedServices}
              priceRange={priceRange || [0, 1000]}
              sortBy={sortBy}
              // onSortChange={handleSortChange}
            />
          </div>

          {/* Map View */}
          <div className={`
            transition-all duration-300 ease-in-out
            ${viewMode === "map" 
              ? "opacity-100 transform translate-x-0" 
              : "opacity-0 transform translate-x-4 pointer-events-none absolute inset-0"
            }
          `}>
            <div className="h-[600px] bg-gray-100 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <Map className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Map View</h3>
                <p className="text-gray-600">
                  Interactive map showing stylist locations will be available soon.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default UnifiedSearch;