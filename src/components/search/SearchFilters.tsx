import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { MapPin, Search } from "lucide-react";

const serviceTypes = [
  "Braiding",
  "Locs & Dreadlocks", 
  "Natural Hair Styling",
  "Wig Installation",
  "Hair Extensions",
  "Protective Styles",
  "Hair Coloring",
  "Hair Treatments"
];

const specialties = [
  "4C Hair Specialist",
  "Children's Hair",
  "Bridal Styling",
  "Ethnic & Cultural Styles",
  "Hair Loss Solutions",
  "Organic Products Only"
];

export const SearchFilters = () => {
  const [location, setLocation] = useState("");
  const [priceRange, setPriceRange] = useState([20, 200]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [open, setOpen] = useState(true);

  const handleServiceChange = (service: string, checked: boolean) => {
    if (checked) {
      setSelectedServices([...selectedServices, service]);
    } else {
      setSelectedServices(selectedServices.filter(s => s !== service));
    }
  };

  const handleSpecialtyChange = (specialty: string, checked: boolean) => {
    if (checked) {
      setSelectedSpecialties([...selectedSpecialties, specialty]);
    } else {
      setSelectedSpecialties(selectedSpecialties.filter(s => s !== specialty));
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

        {/* Service Type */}
        <div className="space-y-3">
          <Label>Service Type</Label>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {serviceTypes.map((service) => (
              <div key={service} className="flex items-center space-x-2">
                <Checkbox
                  id={service}
                  checked={selectedServices.includes(service)}
                  onCheckedChange={(checked) => 
                    handleServiceChange(service, checked as boolean)
                  }
                />
                <Label htmlFor={service} className="text-sm font-normal">
                  {service}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div className="space-y-3">
          <Label>Price Range</Label>
          <div className="px-2">
            <Slider
              value={priceRange}
              onValueChange={setPriceRange}
              max={500}
              min={10}
              step={10}
              className="w-full"
            />
            <div className="flex justify-between text-sm text-muted-foreground mt-2">
              <span>€{priceRange[0]}</span>
              <span>€{priceRange[1]}+</span>
            </div>
          </div>
        </div>

        {/* Specialties */}
        <div className="space-y-3">
          <Label>Specialties</Label>
          <div className="space-y-2">
            {specialties.map((specialty) => (
              <div key={specialty} className="flex items-center space-x-2">
                <Checkbox
                  id={specialty}
                  checked={selectedSpecialties.includes(specialty)}
                  onCheckedChange={(checked) => 
                    handleSpecialtyChange(specialty, checked as boolean)
                  }
                />
                <Label htmlFor={specialty} className="text-sm font-normal">
                  {specialty}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Apply Filters Button */}
        <Button className="w-full" size="lg">
          <Search className="h-4 w-4 mr-2" />
          Apply Filters
        </Button>

        {/* Clear Filters */}
        <Button 
          variant="outline" 
          className="w-full"
          onClick={() => {
            setLocation("");
            setPriceRange([20, 200]);
            setSelectedServices([]);
            setSelectedSpecialties([]);
          }}
        >
          Clear All
        </Button>
      </CardContent>
    </Card>
  );
};