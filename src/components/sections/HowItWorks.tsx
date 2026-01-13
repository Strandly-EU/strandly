import { Search, Smartphone, Scissors, LucideIcon } from "lucide-react";
import { useHowItWorksSteps } from "@/hooks/useCMSContent";

// Icon mapping
const iconMap: Record<string, LucideIcon> = {
  Search,
  Smartphone,
  Scissors,
};

// Fallback steps
const FALLBACK_STEPS = [
  {
    icon: "Search",
    title: "Find Your Style",
    description: "Browse skilled Afro hairstylists and discover your perfect match."
  },
  {
    icon: "Smartphone",
    title: "Book in Seconds",
    description: "Select a service and confirm your appointment instantly."
  },
  {
    icon: "Scissors",
    title: "Look and Feel Your Best",
    description: "Enjoy premium Afro hair care that celebrates your natural beauty."
  }
];

export const HowItWorks = () => {
  const { data: cmsSteps } = useHowItWorksSteps();
  
  // Use CMS data or fallback
  const steps = cmsSteps && cmsSteps.length > 0 
    ? cmsSteps.map(step => ({ icon: step.icon, title: step.title, description: step.description }))
    : FALLBACK_STEPS;

  return (
    <section className="bg-cocoa-brown lg:grid lg:grid-cols-2 lg:items-stretch">
      {/* Image */}
      <div className="relative h-96 lg:h-full lg:order-last">
        <img
          src="/Dark.png"
          alt="Woman with beautiful afro hair styling"
          className="w-3/4 object-cover object-[center_top] mx-auto my-auto"
          style={{ maxWidth: "50%", maxHeight: "100%" }}
        />
      </div>
      {/* Content - Steps */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="space-y-12 w-full">
            <div className="text-center lg:text-left">
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-prata font-bold text-warm-white mb-6">
                How It Works
              </h2>
            </div>
            <div className="space-y-8">
              {steps.map((step, index) => {
                const Icon = iconMap[step.icon] || Search;
                return (
                  <div key={index} className="flex items-start space-x-6">
                    <div className="flex-shrink-0">
                      <div className="w-16 h-16 rounded-full border-2 border-warm-white/30 flex items-center justify-center bg-transparent">
                        <Icon className="h-8 w-8 text-warm-white" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl sm:text-2xl font-prata font-bold text-warm-white mb-3">
                        {step.title}
                      </h3>
                      <p className="text-warm-white font-body text-base sm:text-lg leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
      </div>
    </section>
  );
};