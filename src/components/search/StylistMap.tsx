import { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Navigation, Plus, Minus } from "lucide-react";

// Mock stylists with coordinates for Berlin
const stylists = [
  {
    id: 1,
    name: "Aisha Okafor",
    specialty: "Natural Hair Specialist",
    rating: 4.9,
    reviews: 127,
    image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=300&h=300&fit=crop&crop=face",
    price: "From €45",
    badge: "Top Rated",
    lat: 52.5200,
    lng: 13.4050,
    availability: "Available Today"
  },
  {
    id: 2,
    name: "Keisha Williams",
    specialty: "Braids & Protective Styles",
    rating: 4.8,
    reviews: 89,
    image: "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=300&h=300&fit=crop&crop=face",
    price: "From €60",
    badge: "New",
    lat: 52.5170,
    lng: 13.3888,
    availability: "Next Available: Tomorrow"
  },
  {
    id: 3,
    name: "Zara Johnson",
    specialty: "Locs & Natural Styling",
    rating: 5.0,
    reviews: 156,
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=face",
    price: "From €50",
    badge: "Featured",
    lat: 52.5244,
    lng: 13.4105,
    availability: "Available Today"
  }
];

export const StylistMap = () => {
  const [selectedStylist, setSelectedStylist] = useState<number | null>(null);
  const [mapCenter] = useState({ lat: 52.5200, lng: 13.4050 }); // Berlin center
  const [zoom, setZoom] = useState(13);
  const mapRef = useRef<HTMLDivElement>(null);

  // Simple map visualization using CSS (placeholder for actual map)
  return (
    <div className="h-[600px] relative bg-accent/10 rounded-lg overflow-hidden">
      {/* Mock Map Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-accent/20 to-muted/30">
        {/* Map Controls */}
        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
          <Button
            size="sm"
            variant="outline"
            className="w-10 h-10 p-0 bg-background/90 backdrop-blur-sm"
            onClick={() => setZoom(Math.min(zoom + 1, 18))}
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="w-10 h-10 p-0 bg-background/90 backdrop-blur-sm"
            onClick={() => setZoom(Math.max(zoom - 1, 8))}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="w-10 h-10 p-0 bg-background/90 backdrop-blur-sm"
          >
            <Navigation className="h-4 w-4" />
          </Button>
        </div>

        {/* Street pattern overlay */}
        <div className="absolute inset-0 opacity-20">
          <svg width="100%" height="100%" className="absolute inset-0">
            <defs>
              <pattern id="streets" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                <rect width="100" height="100" fill="transparent" />
                <path d="M0 20h100M0 80h100M20 0v100M80 0v100" stroke="currentColor" strokeWidth="2" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#streets)" />
          </svg>
        </div>

        {/* Stylist Markers */}
        {stylists.map((stylist, index) => (
          <div
            key={stylist.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20"
            style={{
              left: `${30 + index * 25}%`,
              top: `${40 + index * 15}%`,
            }}
            onClick={() => setSelectedStylist(selectedStylist === stylist.id ? null : stylist.id)}
          >
            {/* Marker */}
            <div className={`
              relative w-12 h-12 rounded-full border-4 border-white shadow-lg overflow-hidden
              transition-all duration-300 hover:scale-110
              ${selectedStylist === stylist.id ? 'ring-4 ring-primary scale-110' : ''}
            `}>
              <img
                src={stylist.image}
                alt={stylist.name}
                className="w-full h-full object-cover"
              />
              {stylist.badge === "Top Rated" && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                  <Star className="h-2.5 w-2.5 text-primary-foreground fill-current" />
                </div>
              )}
            </div>

            {/* Popup */}
            {selectedStylist === stylist.id && (
              <Card className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-80 shadow-lg border-0 bg-background/95 backdrop-blur-sm">
                <CardContent className="p-4">
                  <div className="flex gap-3">
                    <img
                      src={stylist.image}
                      alt={stylist.name}
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-1">
                        <div>
                          <h3 className="font-prata font-semibold text-foreground">
                            {stylist.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {stylist.specialty}
                          </p>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {stylist.badge}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center text-sm mb-2">
                        <Star className="h-4 w-4 text-yellow-500 fill-current mr-1" />
                        <span className="font-medium">{stylist.rating}</span>
                        <span className="text-muted-foreground ml-1">
                          ({stylist.reviews} reviews)
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary">
                          {stylist.price}
                        </span>
                        <Button size="sm">
                          View Profile
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        ))}

        {/* Map Labels */}
        <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm rounded-lg px-3 py-2">
          <div className="flex items-center text-sm">
            <div className="w-3 h-3 bg-primary rounded-full mr-2"></div>
            <span>Available Stylists</span>
          </div>
        </div>

        {/* Location Info */}
        <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-sm rounded-lg px-4 py-2">
          <div className="flex items-center text-sm font-medium">
            <MapPin className="h-4 w-4 mr-2 text-primary" />
            Berlin, Germany
          </div>
        </div>
      </div>

      {/* Bottom Card showing selected stylist details */}
      {selectedStylist && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 w-full max-w-md px-4">
          {(() => {
            const stylist = stylists.find(s => s.id === selectedStylist);
            if (!stylist) return null;
            
            return (
              <Card className="shadow-xl border-0 bg-background/95 backdrop-blur-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={stylist.image}
                      alt={stylist.name}
                      className="w-20 h-20 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="font-prata font-semibold text-foreground mb-1">
                        {stylist.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        {stylist.specialty}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary">
                          {stylist.price}
                        </span>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">
                            View Profile
                          </Button>
                          <Button size="sm">
                            Book Now
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </div>
      )}
    </div>
  );
};