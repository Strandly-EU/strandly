import React, { useState, useEffect } from 'react';
import { X, MapPin, Calendar, ChevronDown, Check, Scissors, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface FilterOptions {
  location: string;
  country?: string;
  radius?: number; // in km
  priceRange: [number, number];
  minRating: number; // Deprecated but kept for compatibility
  availability: 'any' | 'today' | 'tomorrow' | 'this-week';
  specialties: string[];
  closestStylist?: boolean;
}

export interface FilterPanelProps {
  filters: FilterOptions;
  onUpdateFilter: (filters: Partial<FilterOptions>) => void;
  onResetFilters: () => void;
  searchHistory: string[];
  onClearHistory: () => void;
  isLoading?: boolean;
  className?: string;
}

const COMMON_SERVICES = [
  "Braids", "Twists", "Locs", "Cornrows", "Weave", 
  "Natural Hair", "Treatment", "Cut", "Color", "Wigs"
];

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  onUpdateFilter,
  onResetFilters,
  searchHistory,
  isLoading,
  className
}) => {
  const [localPriceRange, setLocalPriceRange] = useState(filters.priceRange);

  // Sync local price range when filters change externally
  useEffect(() => {
    setLocalPriceRange(filters.priceRange);
  }, [filters.priceRange]);

  const handlePriceChange = (value: number[]) => {
    setLocalPriceRange([value[0], value[1]]);
  };

  const handlePriceCommit = (value: number[]) => {
    onUpdateFilter({ priceRange: [value[0], value[1]] });
  };

  const toggleService = (service: string) => {
    const current = filters.specialties || [];
    const updated = current.includes(service)
      ? current.filter(s => s !== service)
      : [...current, service];
    onUpdateFilter({ specialties: updated });
  };

  const activeFilterCount = [
    filters.location,
    filters.closestStylist,
    filters.availability !== 'any',
    filters.priceRange[0] > 0 || filters.priceRange[1] < 300,
    (filters.specialties || []).length > 0
  ].filter(Boolean).length;

  return (
    <div className={cn("w-full max-w-sm bg-[#F5E6D3] rounded-xl shadow-lg border border-[#4B2E2B]/10 p-4", className)}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-prata text-xl font-bold text-[#4B2E2B]">Filters</h2>
        {activeFilterCount > 0 && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onResetFilters}
            className="text-[#4B2E2B]/60 hover:text-[#4B2E2B] h-auto p-0 text-xs"
          >
            Clear All
          </Button>
        )}
      </div>

      <div className="space-y-6">
        {/* Location Search */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-[#4B2E2B]">Location</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B2E2B]/50" />
            <Input
              value={filters.location}
              onChange={(e) => onUpdateFilter({ location: e.target.value })}
              placeholder="Enter city or address"
              className="pl-9 bg-white/50 border-[#4B2E2B]/20 focus:border-[#4B2E2B] focus:ring-[#4B2E2B] text-[#4B2E2B] placeholder:text-[#4B2E2B]/40"
            />
            {filters.location && (
              <button
                onClick={() => onUpdateFilter({ location: '' })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4B2E2B]/40 hover:text-[#4B2E2B]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          
          {/* Closest Stylist Toggle */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-[#4B2E2B]" />
              <Label htmlFor="closest-stylist" className="text-sm font-medium text-[#4B2E2B]">Closest Stylist</Label>
            </div>
            <Switch
              id="closest-stylist"
              checked={filters.closestStylist || false}
              onCheckedChange={(checked) => onUpdateFilter({ closestStylist: checked })}
              disabled={!filters.location}
              className="data-[state=checked]:bg-[#4B2E2B]"
            />
          </div>
          {!filters.location && (
            <p className="text-xs text-[#4B2E2B]/50">Enter location to enable closest stylist filter</p>
          )}

          {/* Search History Dropdown (Conditional) */}
          {!filters.location && searchHistory.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-[#4B2E2B]/50 mb-1">Recent Searches</p>
              <div className="flex flex-wrap gap-2">
                {searchHistory.slice(0, 3).map((term, idx) => (
                  <Badge 
                    key={idx}
                    variant="outline" 
                    className="cursor-pointer hover:bg-[#4B2E2B]/10 border-[#4B2E2B]/20 text-[#4B2E2B]/70 font-normal"
                    onClick={() => onUpdateFilter({ location: term })}
                  >
                    {term}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Price Range Slider */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-[#4B2E2B]">Price Range (€)</label>
          </div>
          <Slider
            defaultValue={[0, 300]}
            value={localPriceRange}
            min={0}
            max={300}
            step={10}
            onValueChange={handlePriceChange}
            onValueCommit={handlePriceCommit}
            className="py-4"
          />
          <div className="flex justify-between text-xs text-[#4B2E2B]/70 font-medium">
            <span>€{localPriceRange[0]}</span>
            <span>{localPriceRange[1] === 300 ? '€300+' : `€${localPriceRange[1]}`}</span>
          </div>
          <div className="text-center text-xs text-[#4B2E2B]/50">
            {localPriceRange[0] === 0 && localPriceRange[1] === 300 ? 'Any price' : `€${localPriceRange[0]} - €${localPriceRange[1]}`}
          </div>
        </div>

        {/* Additional Filters Grid */}
        <div className="grid grid-cols-1 gap-3">
          {/* Services Filter */}
          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="outline" 
                className={cn(
                  "w-full justify-between bg-white/50 border-[#4B2E2B]/20 text-[#4B2E2B] hover:bg-[#4B2E2B]/5",
                  (filters.specialties || []).length > 0 && "bg-[#4B2E2B]/10 border-[#4B2E2B]"
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <Scissors className="h-4 w-4" />
                  {(filters.specialties || []).length > 0 
                    ? `${(filters.specialties || []).length} Selected` 
                    : 'Services'}
                </span>
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-2 bg-[#F5E6D3] border-[#4B2E2B]/20">
              <div className="space-y-1 max-h-60 overflow-y-auto">
                {COMMON_SERVICES.map((service) => (
                  <button
                    key={service}
                    onClick={() => toggleService(service)}
                    className={cn(
                      "w-full flex items-center justify-between px-2 py-1.5 text-sm rounded-md hover:bg-[#4B2E2B]/10 text-[#4B2E2B]",
                      (filters.specialties || []).includes(service) && "bg-[#4B2E2B]/10 font-medium"
                    )}
                  >
                    <span>{service}</span>
                    {(filters.specialties || []).includes(service) && <Check className="h-3 w-3" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Availability Filter */}
          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="outline" 
                className={cn(
                  "w-full justify-between bg-white/50 border-[#4B2E2B]/20 text-[#4B2E2B] hover:bg-[#4B2E2B]/5",
                  filters.availability !== 'any' && "bg-[#4B2E2B]/10 border-[#4B2E2B]"
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <Calendar className="h-4 w-4" />
                  {filters.availability === 'any' ? 'Date' : 
                   filters.availability === 'this-week' ? 'This Week' : 
                   filters.availability.charAt(0).toUpperCase() + filters.availability.slice(1)}
                </span>
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-2 bg-[#F5E6D3] border-[#4B2E2B]/20">
              <div className="space-y-1">
                {[
                  { value: 'any', label: 'Any Date' },
                  { value: 'today', label: 'Today' },
                  { value: 'tomorrow', label: 'Tomorrow' },
                  { value: 'this-week', label: 'This Week' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => onUpdateFilter({ availability: option.value as any })}
                    className={cn(
                      "w-full flex items-center justify-between px-2 py-1.5 text-sm rounded-md hover:bg-[#4B2E2B]/10 text-[#4B2E2B]",
                      filters.availability === option.value && "bg-[#4B2E2B]/10 font-medium"
                    )}
                  >
                    <span>{option.label}</span>
                    {filters.availability === option.value && <Check className="h-3 w-3" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Apply Button */}
        <Button 
          className="w-full bg-[#3E2723] hover:bg-[#2D1B18] text-[#F5E6D3] font-medium py-6"
        >
          {isLoading ? 'Updating...' : `Show ${activeFilterCount > 0 ? 'Filtered' : 'All'} Stylists`}
        </Button>
      </div>
    </div>
  );
};
