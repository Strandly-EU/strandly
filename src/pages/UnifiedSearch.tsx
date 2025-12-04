import React, { useState, useEffect } from 'react';
import { HeaderSimple } from '@/components/layout/HeaderSimple';
import Footer from '@/components/layout/Footer';
import { FilterPanel } from '@/components/search/FilterPanel';
import { UnifiedStylistGrid } from '@/components/search/UnifiedStylistGrid';
import { Button } from '@/components/ui/button';
import { Filter, Search as SearchIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { simpleDirectusApi } from '@/lib/simple-directus-api';

const UnifiedSearch: React.FC = () => {
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [closestStylist, setClosestStylist] = useState(false);
  
  // Services state
  const [services, setServices] = useState<{ id: number; name: string }[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);

  // Fetch services on mount
  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoadingServices(true);
        const serviceData = await simpleDirectusApi.getAllServices();
        setServices(serviceData.map(s => ({ id: s.id, name: s.name })));
      } catch (error) {
        console.error('Failed to fetch services:', error);
      } finally {
        setLoadingServices(false);
      }
    };
    fetchServices();
  }, []);

  // Load search parameters from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('q') || '';
    const location = urlParams.get('location') || '';
    
    setSearchQuery(query);
    setSearchLocation(location);
  }, []);

  // Update URL when search parameters change
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('q', searchQuery);
    url.searchParams.set('location', searchLocation || filterLocation);
    
    window.history.replaceState({}, '', url.toString());
  }, [searchQuery, searchLocation, filterLocation]);

  const clearFilters = () => {
    setSearchQuery('');
    setSearchLocation('');
    setFilterLocation('');
    setSelectedServices([]);
    setClosestStylist(false);
  };

  const hasActiveFilters = filterLocation || selectedServices.length > 0 || closestStylist;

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
              
              {hasActiveFilters && (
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
              {/* View toggle can be added here if needed */}
            </div>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="mb-8">
            <FilterPanel
              filters={{
                location: filterLocation,
                specialties: selectedServices,
                closestStylist: closestStylist
              }}
              services={services}
              onUpdateFilter={(newFilters) => {
                if (newFilters.location !== undefined) setFilterLocation(newFilters.location);
                if (newFilters.specialties !== undefined) setSelectedServices(newFilters.specialties);
                if (newFilters.closestStylist !== undefined) setClosestStylist(newFilters.closestStylist);
              }}
              onResetFilters={clearFilters}
              searchHistory={[]}
              onClearHistory={() => {}}
              isLoading={loadingServices}
            />
          </div>
        )}

        {/* Results */}
        <div className="relative">
          {/* Grid View */}
          <div className="opacity-100 transform translate-x-0 transition-all duration-300 ease-in-out">
            <UnifiedStylistGrid 
              columns={showFilters ? 3 : 4} 
              query={searchQuery} 
              location={filterLocation || searchLocation}
              selectedServices={selectedServices}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default UnifiedSearch;