import { Search, Smartphone, Scissors } from "lucide-react";
import processImage from "@/assets/hero-image.png";

const steps = [
  {
    icon: Search,
    title: "Find Your Style",
    description: "Browse skilled Afro hairstylists and discover your perfect match."
  },
  {
    icon: Smartphone,
    title: "Book in Seconds",
    description: "Select a service and confirm your appointment instantly."
  },
  {
    icon: Scissors,
    title: "Look and Feel Your Best",
    description: "Enjoy premium Afro hair care that celebrates your natural beauty."
  }
];

export const HowItWorks = () => {
  return (
    <section className="py-16 sm:py-20 bg-strandly-brown">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Content - Steps */}
          <div className="space-y-12">
            <div className="text-center lg:text-left">
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-prata font-bold text-warm-white mb-6">
                How It Works
              </h2>
            </div>

            <div className="space-y-8">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={index} className="flex items-start space-x-6">
                    {/* Icon Circle */}
                    <div className="flex-shrink-0">
                      <div className="w-16 h-16 rounded-full border-2 border-warm-white/30 flex items-center justify-center bg-transparent">
                        <Icon className="h-8 w-8 text-warm-white" />
                      </div>
                    </div>
                    
                    {/* Content */}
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

          {/* Right Content - Portrait Image */}
          <div className="relative">
            <div className="relative h-96 lg:h-[500px] rounded-2xl overflow-hidden">
              <img
                src={processImage}
                alt="Woman with beautiful afro hair styling"
                className="w-full h-full object-cover object-center"
              />
              {/* Subtle overlay for better text contrast if needed
              <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" /> */}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};