import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { MapPin, Search, ChevronDown, ChevronUp } from "lucide-react";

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
    <Card className="sticky top-8 bg-warm-beige border-strandly-brown/30 shadow-elegant">
      <CardHeader 
        className="cursor-pointer hover:bg-strandly-brown/5 transition-colors duration-200 rounded-t-lg"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-display text-strandly-brown">Filters</CardTitle>
          {open ? (
            <ChevronUp className="h-5 w-5 text-strandly-brown" />
          ) : (
            <ChevronDown className="h-5 w-5 text-strandly-brown" />
          )}
        </div>
      </CardHeader>
      <CardContent className={`space-y-6 transition-all duration-300 ${open ? 'block' : 'hidden'}`}>
        {/* Location Search */}
        <div className="space-y-2">
          <Label htmlFor="location" className="text-strandly-brown font-medium">Location</Label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-strandly-brown/60" />
            <Input
              id="location"
              placeholder="Enter city or address"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="pl-10 bg-background border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown text-strandly-brown"
            />
          </div>
        </div>

        {/* Services */}
        <div className="space-y-3">
          <Label className="text-strandly-brown font-medium">Services</Label>
          <div className="max-h-64 overflow-y-auto space-y-2 pr-2">
            <div className="grid grid-cols-1 gap-2">
              {allServices.map((service) => (
                <button
                  key={service}
                  type="button"
                  onClick={() => handleServiceChange(service, !selectedServices.includes(service))}
                  className={`px-3 py-2 text-sm rounded-lg border transition-colors font-body text-left ${
                    selectedServices.includes(service)
                      ? "bg-strandly-brown text-white border-strandly-brown"
                      : "bg-background text-strandly-brown border-strandly-brown/30 hover:border-strandly-brown/50"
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
          <Label className="text-strandly-brown font-medium">Price Range (€)</Label>
          <div className="px-2">
            <Slider
              value={priceRange}
              onValueChange={setPriceRange}
              max={300}
              min={20}
              step={5}
              className="w-full"
            />
            <div className="flex justify-between text-sm text-strandly-brown/70 mt-2">
              <span>€{priceRange[0]}</span>
              <span>€{priceRange[1]}</span>
            </div>
            <div className="text-xs text-strandly-brown/60 text-center mt-1">
              {priceRange[0] === 20 && priceRange[1] === 300 ? "Any price" : `€${priceRange[0]} - €${priceRange[1]}`}
            </div>
          </div>
        </div>

        {/* Apply Filters Button */}
        <Button 
          className="w-full bg-strandly-brown hover:bg-[#8B4513] text-white font-body" 
          size="lg" 
          onClick={onApplyFilters}
        >
          <Search className="h-4 w-4 mr-2" />
          Apply Filters
        </Button>

        {/* Clear Filters */}
        <Button 
          variant="outline" 
          className="w-full text-strandly-brown border-strandly-brown/30 hover:bg-strandly-brown/10 font-body"
          onClick={onClearFilters}
        >
          Clear All
        </Button>
      </CardContent>
    </Card>
  );
};