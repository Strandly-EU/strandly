import { logger } from '@/utils/logger';

import { StylistCard, type Stylist } from "@/components/ui/stylist-card";

// Example usage of StylistCard component
export const StylistCardExample = () => {
  // Example stylist data
  const exampleStylist: Stylist = {
    id: "example-1",
    name: "Aisha Moore",
    location: "Musterstraße 12 10115 Berlin",
    rating: 5.0,
    image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&h=400&fit=crop&crop=face",
    isTopRated: true,
    isFavorite: false,
    services: [
      { id: "1", name: "4C Hair Care", price: 50, duration: 60, duration_minutes: 60, description: "Specialized care for 4C hair" },
      { id: "2", name: "Protective Styling", price: 80, duration: 120, duration_minutes: 120, description: "Protective styling techniques" },
      { id: "3", name: "Hair Treatments", price: 60, duration: 90, duration_minutes: 90, description: "Deep conditioning treatments" }
    ],
    experience: "5+ years",
    priceRange: "€45-€80"
  };

  const handleBookNow = (stylist: Stylist) => {

    // Implement your booking logic here
    alert(`Booking ${stylist.name} - Coming soon!`);
  };

  const handleToggleFavorite = (stylistId: string) => {
    logger.debug("Toggling favorite for stylist:", stylistId);
    // Implement your favorite toggle logic here
    alert(`Toggling favorite for stylist ${stylistId}`);
  };

  return (
    <div className="p-8 bg-background min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-prata font-bold text-foreground mb-8 text-center">
          StylistCard Component Example
        </h1>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {/* Single card example */}
          <StylistCard
            stylist={exampleStylist}
            onBookNow={handleBookNow}
            onToggleFavorite={handleToggleFavorite}
          />
          
          {/* Card without favorite button */}
          <StylistCard
            stylist={{
              ...exampleStylist,
              id: "example-2",
              name: "Naomi Ray",
              image: "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=400&h=400&fit=crop&crop=face",
              isFavorite: true
            }}
            onBookNow={handleBookNow}
            showFavoriteButton={false}
          />
          
          {/* Card without top rated badge */}
          <StylistCard
            stylist={{
              ...exampleStylist,
              id: "example-3",
              name: "Zara Johnson",
              image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&crop=face",
              isTopRated: false,
              rating: 4.8
            }}
            onBookNow={handleBookNow}
            showTopRatedBadge={false}
          />
          
          {/* Card with custom styling */}
          <StylistCard
            stylist={{
              ...exampleStylist,
              id: "example-4",
              name: "Maya Thompson",
              image: "https://images.unsplash.com/photo-1551836022-deb4988cc6c0?w=400&h=400&fit=crop&crop=face",
              location: "Friedrichstraße 15 10117 Berlin",
              rating: 4.7
            }}
            onBookNow={handleBookNow}
            className="ring-2 ring-primary/20"
          />
        </div>
        
        <div className="mt-12 p-6 bg-card rounded-lg border">
          <h2 className="text-2xl font-prata font-semibold text-foreground mb-4">
            Usage Instructions
          </h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              The <code className="bg-muted px-2 py-1 rounded text-sm">StylistCard</code> component is fully reusable and customizable.
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Pass stylist data through the <code className="bg-muted px-2 py-1 rounded text-sm">stylist</code> prop</li>
              <li>Handle booking with <code className="bg-muted px-2 py-1 rounded text-sm">onBookNow</code> callback</li>
              <li>Handle favorites with <code className="bg-muted px-2 py-1 rounded text-sm">onToggleFavorite</code> callback</li>
              <li>Customize appearance with <code className="bg-muted px-2 py-1 rounded text-sm">className</code> prop</li>
              <li>Show/hide elements with <code className="bg-muted px-2 py-1 rounded text-sm">showFavoriteButton</code> and <code className="bg-muted px-2 py-1 rounded text-sm">showTopRatedBadge</code></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
