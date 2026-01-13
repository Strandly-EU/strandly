import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import heroImage from "@/assets/hero-image.png";
import { useSiteSettings } from "@/hooks/useCMSContent";
import { getAssetUrl } from "@/lib/cms-api";

// Fallback content if CMS is unavailable
const FALLBACK = {
  hero_title: "Afro Hair Care, Elevated.",
  hero_subtitle: "Find and book Europe's best Afro hair stylists, effortless, premium, and near you.",
  hero_search_placeholder_service: "Search by service",
  hero_search_placeholder_location: "Search by location",
};

export const HeroSection = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [location, setLocation] = useState("");
  const navigate = useNavigate();
  
  const { data: settings } = useSiteSettings();
  
  // Use CMS data or fallback
  const title = settings?.hero_title || FALLBACK.hero_title;
  const subtitle = settings?.hero_subtitle || FALLBACK.hero_subtitle;
  const servicePlaceholder = settings?.hero_search_placeholder_service || FALLBACK.hero_search_placeholder_service;
  const locationPlaceholder = settings?.hero_search_placeholder_location || FALLBACK.hero_search_placeholder_location;
  const heroImageUrl = settings?.hero_image ? getAssetUrl(settings.hero_image) : heroImage;

  return (
    <section className="min-h-screen grid lg:grid-cols-2 items-center bg-background relative overflow-hidden">
      {/* Left Content */}
      <div className="space-y-8 px-6 md:px-12 lg:px-16 xl:px-24 py-16 lg:py-24 max-w-2xl w-full mx-auto text-center lg:text-left">
        <div className="space-y-6 animate-fade-in">
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl xl:text-7xl text-foreground leading-tight">
            {title}
          </h1>
          <p className="font-body text-lg md:text-xl lg:text-2xl text-foreground leading-relaxed max-w-lg">
            {subtitle}
          </p>
        </div>

        {/* Search Form */}
        <div className="rounded-2xl p-5 md:p-6 border shadow-soft bg-background/40 backdrop-blur supports-[backdrop-filter]:bg-background/25 border-border/50 max-w-3xl mx-auto lg:mx-0 animate-slide-up delay-100" style={{ backgroundColor: "rgba(101, 67, 33, 0.07)" }}>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4 items-center">
            <Input
              placeholder={servicePlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-12 bg-background/70 border border-border/40 text-foreground placeholder:text-muted-foreground rounded-xl font-body"
            />
            <Input
              placeholder={locationPlaceholder}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-12 bg-background/70 border border-border/40 text-foreground placeholder:text-muted-foreground rounded-xl font-body"
            />
            {/* Mobile: Full-width button, Desktop: Circular button */}
            <Button 
              variant="hero"
              size="lg"
              className="h-12 sm:w-12 w-full sm:rounded-full rounded-xl sm:p-0 px-4 bg-cocoa-brown hover:bg-cocoa-brown/90 text-white justify-center font-body"
              aria-label="Search stylists"
              onClick={() => navigate('/search')}
            >
              <Search className="h-5 w-5 sm:mr-0 mr-2" />
              <span className="sm:hidden">Search Stylists</span>
            </Button>
          </div>
        </div>


      </div>

      {/* Right Image */}
      <div className="relative order-2 lg:order-2 h-full flex items-end justify-center lg:justify-start">
        <div className="relative h-full w-full flex">
          <img
            src={heroImageUrl || heroImage}
            alt="Woman with beautiful afro hair styling"
            className="w-full h-full object-cover object-center"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              // Fallback to a public path first, then to a reliable remote image
              if (!target.dataset.fallback) {
                target.dataset.fallback = "1";
                target.src = "/hero-image.png"; // if present in public/
              } else {
                target.src = "/placeholder.svg";
              }
            }}
          />  
        </div>
      </div>
    </section>
  );
};