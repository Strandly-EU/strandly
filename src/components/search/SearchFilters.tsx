import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { MapPin, Search } from "lucide-react";

// All services from the backend (filtered to exclude badges and include only actual hair services)
const allServices = [
  "Afro Hair Wash & Style",
  "Braiding (Small)",
  "Braiding (Medium)", 
  "Braiding (Large)",
  "Twists & Coils",
  "Extensions Installation",
  "Hair Treatment & Deep Conditioning",
  "Haircut & Shape",
  "Olaplex Treatment",
  "Relaxer Treatment",
  "Silk Press",
  "Silk Press & Trim",
  "Full Head Highlights",
  "Braids & Extensions Consultation"
];

interface SearchFiltersProps {
  location: string;
  setLocation: (location: string) => void;
  priceRange: [number, number];
  setPriceRange: (range: [number, number]) => void;
  selectedServices: string[];
  setSelectedServices: (services: string[]) => void;
  onApplyFilters: () => void;
  onClearFilters: () => void;
}

export const SearchFilters = ({
  location,
  setLocation,
  priceRange,
  setPriceRange,
  selectedServices,
  setSelectedServices,
  onApplyFilters,
  onClearFilters
}: SearchFiltersProps) => {
  const [open, setOpen] = useState(true);

  const handleServiceChange = (service: string, checked: boolean) => {
    if (checked) {
      setSelectedServices([...selectedServices, service]);
    } else {
      setSelectedServices(selectedServices.filter(s => s !== service));
    }
  };

  return (
    <Card className="sticky top-8">
      <CardHeader className="cursor-pointer" onClick={() => setOpen(!open)}>
        <CardTitle className="text-lg font-display">Filters</CardTitle>
      </CardHeader>
      <CardContent className={`space-y-6 transition-all duration-300 ${open ? 'block' : 'hidden'}`}>
        {/* Location Search */}
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="location"
              placeholder="Enter city or address"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Services */}
        <div className="space-y-3">
          <Label>Services</Label>
          <div className="max-h-64 overflow-y-auto space-y-2 pr-2">
            <div className="grid grid-cols-1 gap-2">
              {allServices.map((service) => (
                <button
                  key={service}
                  type="button"
                  onClick={() => handleServiceChange(service, !selectedServices.includes(service))}
                  className={`px-3 py-2 text-sm rounded-lg border transition-colors font-body text-left ${
                    selectedServices.includes(service)
                      ? "bg-cocoa-brown text-white border-cocoa-brown"
                      : "bg-background text-foreground border-border/30 hover:border-cocoa-brown/50"
                  }`}
                >
                  {service}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Price Range */}
        <div className="space-y-3">
          <Label>Price Range (€)</Label>
          <div className="px-2">
            <Slider
              value={priceRange}
              onValueChange={setPriceRange}
              max={300}
              min={20}
              step={5}
              className="w-full"
            />
            <div className="flex justify-between text-sm text-muted-foreground mt-2">
              <span>€{priceRange[0]}</span>
              <span>€{priceRange[1]}</span>
            </div>
            <div className="text-xs text-muted-foreground text-center mt-1">
              {priceRange[0] === 20 && priceRange[1] === 300 ? "Any price" : `€${priceRange[0]} - €${priceRange[1]}`}
            </div>
          </div>
        </div>

        {/* Apply Filters Button */}
        <Button className="w-full" size="lg" onClick={onApplyFilters}>
          <Search className="h-4 w-4 mr-2" />
          Apply Filters
        </Button>

        {/* Clear Filters */}
        <Button 
          variant="outline" 
          className="w-full"
          onClick={onClearFilters}
        >
          Clear All
        </Button>
      </CardContent>
    </Card>
  );
};