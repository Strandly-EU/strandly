import { HeroSection } from "@/components/sections/HeroSection";

// Test page to verify the updated hero section design
export default function HeroTest() {
  return (
    <div className="min-h-screen bg-background">
      <HeroSection />
      
      {/* Design Notes */}
      <div className="bg-card p-8 m-8 rounded-2xl border border-border/30">
        <h2 className="text-xl font-display font-semibold text-foreground mb-4">
          Updated Hero Section Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-display font-semibold text-foreground mb-3">Content Updates</h3>
            <ul className="space-y-2 font-body text-muted-foreground">
              <li>• "Afro Hair Care, Elevated." headline</li>
              <li>• "Find and book Europe's best Afro hair stylists" description</li>
              <li>• Service and Location search inputs with labels</li>
              <li>• "Book a Stylist Now" button with star icon</li>
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-display font-semibold text-foreground mb-3">Design Features</h3>
            <ul className="space-y-2 font-body text-muted-foreground">
              <li>• Left content, right image layout</li>
              <li>• Proper form labels and styling</li>
              <li>• Gold button with star icon</li>
              <li>• Responsive design</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
