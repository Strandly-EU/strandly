import { HowItWorks } from "@/components/sections/HowItWorks";

// Test page to verify the How It Works section design
export default function HowItWorksTest() {
  return (
    <div className="min-h-screen bg-background">
      <HowItWorks />
      
      {/* Design Notes */}
      <div className="bg-card p-8 m-8 rounded-2xl border border-border/30">
        <h2 className="text-2xl font-display font-semibold text-foreground mb-4">
          How It Works Section Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-display font-semibold text-foreground mb-3">Design Elements</h3>
            <ul className="space-y-2 font-body text-muted-foreground">
              <li>• Strandly brown background (#4B2E2B)</li>
              <li>• Gold title and step titles (#C9A66B)</li>
              <li>• White text for descriptions</li>
              <li>• Gold outlined icons in circles</li>
              <li>• Portrait image on the right</li>
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-display font-semibold text-foreground mb-3">Content Structure</h3>
            <ul className="space-y-2 font-body text-muted-foreground">
              <li>• "How It Works" main title</li>
              <li>• Find Your Style (Search icon)</li>
              <li>• Book in Seconds (Phone icon)</li>
              <li>• Look and Feel Your Best (Scissors icon)</li>
              <li>• Two-column layout</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
