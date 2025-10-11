import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";

// Test page to verify the new styling from landing page
export default function StyleTest() {
  const testStylist: Stylist = {
    id: "test-1",
    name: "Test Stylist",
    location: "Test Location, Berlin",
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&h=400&fit=crop&crop=face",
    isTopRated: true,
    isFavorite: false,
    services: [
      { id: "1", name: "Test Service 1", price: 50, duration: 60, description: "Test service description" },
      { id: "2", name: "Test Service 2", price: 75, duration: 90, description: "Another test service" }
    ],
    experience: "5+ years",
    priceRange: "€50-€100"
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-display font-bold text-foreground mb-4">
            Style Test Page
          </h1>
          <p className="text-lg font-body text-muted-foreground">
            Testing the new design system from landing page
          </p>
        </div>

        {/* Color Test */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-warm-beige p-4 rounded-lg text-cocoa-brown">
            <h3 className="font-semibold">Warm Beige</h3>
            <p className="text-sm">bg-warm-beige</p>
          </div>
          <div className="bg-cocoa-brown p-4 rounded-lg text-warm-white">
            <h3 className="font-semibold">Cocoa Brown</h3>
            <p className="text-sm">bg-cocoa-brown</p>
          </div>
          <div className="bg-warm-white p-4 rounded-lg text-cocoa-brown border border-cocoa-brown/20">
            <h3 className="font-semibold">Warm White</h3>
            <p className="text-sm">bg-warm-white</p>
          </div>
          <div className="bg-caramel-gold p-4 rounded-lg text-warm-white">
            <h3 className="font-semibold">Caramel Gold</h3>
            <p className="text-sm">bg-caramel-gold</p>
          </div>
        </div>

        {/* Gradient Test */}
        <div className="space-y-4">
          <h2 className="text-2xl font-display font-semibold text-foreground">Gradients</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-warm p-8 rounded-lg text-warm-white">
              <h3 className="text-xl font-display font-semibold">Warm Gradient</h3>
              <p className="font-body">bg-gradient-warm</p>
            </div>
            <div className="bg-gradient-subtle p-8 rounded-lg text-cocoa-brown">
              <h3 className="text-xl font-display font-semibold">Subtle Gradient</h3>
              <p className="font-body">bg-gradient-subtle</p>
            </div>
          </div>
        </div>

        {/* Shadow Test */}
        <div className="space-y-4">
          <h2 className="text-2xl font-display font-semibold text-foreground">Shadows</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-warm-white p-6 rounded-lg shadow-soft">
              <h3 className="font-display font-semibold text-cocoa-brown">Soft Shadow</h3>
              <p className="text-sm font-body text-muted-foreground">shadow-soft</p>
            </div>
            <div className="bg-warm-white p-6 rounded-lg shadow-elegant">
              <h3 className="font-display font-semibold text-cocoa-brown">Elegant Shadow</h3>
              <p className="text-sm font-body text-muted-foreground">shadow-elegant</p>
            </div>
            <div className="bg-warm-white p-6 rounded-lg shadow-warm">
              <h3 className="font-display font-semibold text-cocoa-brown">Warm Shadow</h3>
              <p className="text-sm font-body text-muted-foreground">shadow-warm</p>
            </div>
          </div>
        </div>

        {/* Button Test */}
        <div className="space-y-4">
          <h2 className="text-2xl font-display font-semibold text-foreground">Buttons</h2>
          <div className="flex flex-wrap gap-4">
            <Button variant="default">Default</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="hero">Hero</Button>
            <Button variant="cta">CTA</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="link">Link</Button>
          </div>
        </div>

        {/* StylistCard Test */}
        <div className="space-y-4">
          <h2 className="text-2xl font-display font-semibold text-foreground">StylistCard</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <StylistCard
              stylist={testStylist}
              onBookNow={(stylist) => stylist.name}
              onToggleFavorite={(id) => id}
            />
          </div>
        </div>

        {/* Typography Test */}
        <div className="space-y-4">
          <h2 className="text-2xl font-display font-semibold text-foreground">Typography</h2>
          <div className="space-y-2">
            <h1 className="text-4xl font-display text-foreground">Heading 1 - Prata Font</h1>
            <h2 className="text-3xl font-display text-foreground">Heading 2 - Prata Font</h2>
            <h3 className="text-2xl font-display text-foreground">Heading 3 - Prata Font</h3>
            <p className="text-lg font-body text-foreground">Body text - Open Sans font</p>
            <p className="text-base font-body text-muted-foreground">Muted text - Open Sans font</p>
          </div>
        </div>
      </div>
    </div>
  );
}
