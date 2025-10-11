import { StylistCard, type Stylist } from "@/components/ui/stylist-card";

// Test page to verify the updated card design
export default function CardTest() {
  const testStylists: Stylist[] = [
    {
      id: "test-1",
      name: "Aisha Moore",
      location: "Berlin",
      rating: 5.0,
      image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&h=400&fit=crop&crop=face",
      isTopRated: true,
      isFavorite: false,
      services: [
        { id: "1", name: "Natural Hair Care", price: 45, duration: 60, description: "Natural hair care service" },
        { id: "2", name: "Protective Styling", price: 80, duration: 120, description: "Protective styling service" }
      ],
      experience: "5+ years",
      priceRange: "€45-€80"
    },
    {
      id: "test-2",
      name: "Nadia James",
      location: "Paris",
      rating: 5.0,
      image: "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=400&h=400&fit=crop&crop=face",
      isTopRated: true,
      isFavorite: true,
      services: [
        { id: "3", name: "Box Braids", price: 120, duration: 180, description: "Professional box braids" },
        { id: "4", name: "Cornrows", price: 60, duration: 90, description: "Traditional cornrows" }
      ],
      experience: "3+ years",
      priceRange: "€60-€100"
    },
    {
      id: "test-3",
      name: "Lauren Williams",
      location: "London",
      rating: 4.9,
      image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&crop=face",
      isTopRated: false,
      isFavorite: false,
      services: [
        { id: "5", name: "Braids", price: 100, duration: 150, description: "Various braiding styles" },
        { id: "6", name: "Wig Installation", price: 80, duration: 120, description: "Professional wig installation" }
      ],
      experience: "7+ years",
      priceRange: "€50-€90"
    }
  ];

  const handleBookNow = (stylist: Stylist) => {

    alert(`Viewing profile for ${stylist.name}`);
  };

  const handleToggleFavorite = (_stylistId: string) => {
    // Handle favorite toggle
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-display font-bold text-foreground mb-4">
            Updated Stylist Cards
          </h1>
          <p className="text-lg font-body text-muted-foreground">
            Testing the updated card design with increased border radius, Open Sans font, darker overlay, and clean layout without button
          </p>
        </div>

        {/* Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {testStylists.map((stylist) => (
            <StylistCard
              key={stylist.id}
              stylist={stylist}
              onBookNow={handleBookNow}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>

        {/* Design Features */}
        <div className="mt-16 p-8 bg-card rounded-2xl border border-border/30">
          <h2 className="text-2xl font-display font-semibold text-foreground mb-6">
            New Design Features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-display font-semibold text-foreground mb-3">Visual Updates</h3>
              <ul className="space-y-2 font-body text-muted-foreground">
                <li>• Increased border radius (rounded-3xl)</li>
                <li>• Gold hover border (#C9A66B)</li>
                <li>• Darker overlay on hover (cocoa-brown/40)</li>
                <li>• Open Sans font for all text</li>
                <li>• Star rating below name in brown</li>
                <li>• Clean layout without action button</li>
                <li>• Enhanced shadow effects</li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-display font-semibold text-foreground mb-3">Accessibility</h3>
              <ul className="space-y-2 font-body text-muted-foreground">
                <li>• 4.5:1 contrast ratio maintained</li>
                <li>• Proper focus indicators</li>
                <li>• Semantic HTML structure</li>
                <li>• Keyboard navigation support</li>
                <li>• Screen reader friendly</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
