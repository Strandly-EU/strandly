import React from "react";
import { StylistCard } from "@/components/ui/stylist-card";
import BookingButton from "@/components/booking/BookingButton";
import { Service } from "@/components/booking/BookingModal";

const BookingDemo = () => {
  // Sample services for demo
  const sampleServices: Service[] = [
    {
      id: "1",
      name: "Knotless Braids (medium length)",
      price: 140,
      duration: 180,
      description: "Professional knotless braids with medium length"
    },
    {
      id: "2", 
      name: "Deep Conditioning / Protein Treatment",
      price: 45,
      duration: 60,
      description: "Intensive hair treatment for healthy hair"
    },
    {
      id: "3",
      name: "Hair Wash & Style",
      price: 35,
      duration: 45,
      description: "Complete wash and styling service"
    },
    {
      id: "4",
      name: "Haircut & Shape",
      price: 55,
      duration: 90,
      description: "Professional haircut and shaping"
    }
  ];

  // Sample stylists for demo
  const sampleStylists = [
    {
      id: 1,
      name: "Sarah Johnson",
      location: "London, UK",
      rating: 4.9,
      image: "/api/placeholder/300/200",
      services: sampleServices,
      experience: "5+ years",
      priceRange: "€35-€140",
      specialties: ["Braiding", "Hair Treatments", "Styling"],
      tags: ["Top Rated", "Popular"],
      bio: "Specialized in Afro hair care with over 5 years of experience in professional styling and treatments."
    },
    {
      id: 2,
      name: "Aisha Williams",
      location: "Manchester, UK", 
      rating: 4.8,
      image: "/api/placeholder/300/200",
      services: sampleServices,
      experience: "3+ years",
      priceRange: "€40-€120",
      specialties: ["Natural Hair", "Protective Styles", "Color"],
      tags: ["New"],
      bio: "Passionate about natural hair care and creating beautiful protective styles that promote healthy hair growth."
    },
    {
      id: 3,
      name: "Keisha Brown",
      location: "Birmingham, UK",
      rating: 4.7,
      image: "/api/placeholder/300/200", 
      services: sampleServices,
      experience: "7+ years",
      priceRange: "€50-€160",
      specialties: ["Locs", "Twists", "Hair Care"],
      tags: ["Expert"],
      bio: "Expert in loc maintenance and natural hair care with a focus on long-term hair health and beauty."
    }
  ];

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="font-display text-4xl md:text-5xl text-foreground mb-4">
            Booking System Demo
          </h1>
          <p className="font-body text-lg text-muted-foreground max-w-2xl mx-auto">
            Click the "Book Now" button on any stylist card to see the booking modal in action
          </p>
        </div>

        {/* Standalone Booking Button Demo */}
        <div className="mb-12">
          <h2 className="font-display text-2xl text-foreground mb-6 text-center">
            Standalone Booking Button
          </h2>
          <div className="flex justify-center gap-4">
            <BookingButton
              stylist={sampleStylists[0]}
              size="sm"
              showIcon={true}
            />
            <BookingButton
              stylist={sampleStylists[0]}
              size="md"
              showIcon={true}
            />
            <BookingButton
              stylist={sampleStylists[0]}
              size="lg"
              showIcon={true}
            />
          </div>
        </div>

        {/* Stylist Cards with Booking */}
        <div className="mb-12">
          <h2 className="font-display text-2xl text-foreground mb-6 text-center">
            Stylist Cards with Booking
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sampleStylists.map((stylist) => (
              <StylistCard
                key={stylist.id}
                stylist={stylist}
                showFavoriteButton={true}
                showTopRatedBadge={true}
              />
            ))}
          </div>
        </div>

        {/* Features List */}
        <div className="bg-card rounded-2xl p-8 border border-border/30">
          <h2 className="font-display text-2xl text-foreground mb-6 text-center">
            Booking Features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📅</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                Date Selection
              </h3>
              <p className="font-body text-muted-foreground text-sm">
                Choose from available dates with easy week view
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⏰</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                Time Slots
              </h3>
              <p className="font-body text-muted-foreground text-sm">
                Morning, afternoon, and evening time slots
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">💇</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                Service Selection
              </h3>
              <p className="font-body text-muted-foreground text-sm">
                Multiple services with pricing and duration
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🎫</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                Promo Codes
              </h3>
              <p className="font-body text-muted-foreground text-sm">
                Apply discount codes for savings
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">💰</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                Price Summary
              </h3>
              <p className="font-body text-muted-foreground text-sm">
                Clear pricing breakdown with totals
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">✅</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                Easy Confirmation
              </h3>
              <p className="font-body text-muted-foreground text-sm">
                One-click booking confirmation
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingDemo;
