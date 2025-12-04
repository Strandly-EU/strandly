import React from 'react';
import { X, MapPin, ChevronDown, Check, Scissors, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  specialties: string[]; // Service IDs
  closestStylist?: boolean;
}

export interface FilterPanelProps {
  filters: FilterOptions;
  services: { id: number; name: string }[]; // Services from backend
  onUpdateFilter: (filters: Partial<FilterOptions>) => void;
  onResetFilters: () => void;
  searchHistory: string[];
  onClearHistory: () => void;
  isLoading?: boolean;
  className?: string;
}

// Services are now passed as props from the parent component

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  services,
  onUpdateFilter,
  onResetFilters,
  searchHistory,
  isLoading,
  className
}) => {
  // Price range state removed - no longer needed

  const toggleService = (serviceId: string) => {
    const current = filters.specialties || [];
    const updated = current.includes(serviceId)
      ? current.filter(s => s !== serviceId)
      : [...current, serviceId];
    onUpdateFilter({ specialties: updated });
  };

  const activeFilterCount = [
    filters.location,
    filters.closestStylist,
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

        {/* Price Range Slider - REMOVED */}

        {/* Service Filter */}
        <div className="space-y-3">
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
                {services.length > 0 ? (
                  services.map((service) => (
                    <button
                      key={service.id}
                      onClick={() => toggleService(String(service.id))}
                      className={cn(
                        "w-full flex items-center justify-between px-2 py-1.5 text-sm rounded-md hover:bg-[#4B2E2B]/10 text-[#4B2E2B]",
                        (filters.specialties || []).includes(String(service.id)) && "bg-[#4B2E2B]/10 font-medium"
                      )}
                    >
                      <span>{service.name}</span>
                      {(filters.specialties || []).includes(String(service.id)) && <Check className="h-3 w-3" />}
                    </button>
                  ))
                ) : (
                  <div className="text-sm text-[#4B2E2B]/50 text-center py-2">
                    {isLoading ? 'Loading services...' : 'No services available'}
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* Availability Filter - REMOVED */}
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
