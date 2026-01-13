import { Card, CardContent } from "@/components/ui/card";
import { Star, Quote } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useTestimonials } from "@/hooks/useCMSContent";
import { getAssetUrl } from "@/lib/cms-api";

// Fallback testimonials
const FALLBACK_TESTIMONIALS = [
  {
    name: "Sarah Adebayo",
    location: "Berlin",
    rating: 5,
    text: "I finally found a stylist who truly understands my hair texture. The braiding work was absolutely stunning and lasted for months. Strandly made it so easy to find exactly what I needed.",
    image: "/placeholder.svg",
    service: "Box Braids"
  },
  {
    name: "Amara Okoye",
    location: "Munich",
    rating: 5,
    text: "The wig installation was flawless! My stylist took time to understand exactly what I wanted and delivered beyond my expectations. I've never felt more confident with my hair.",
    image: "/placeholder.svg",
    service: "Wig Installation"
  },
  {
    name: "Chiamaka Nwosu",
    location: "Hamburg",
    rating: 5,
    text: "My natural hair has never felt so healthy and looked so good. The deep conditioning treatment and styling were top-notch. Highly recommend for anyone looking for quality natural hair care.",
    image: "/placeholder.svg",
    service: "Natural Hair Treatment"
  }
];

export const Testimonials = () => {
  const { data: cmsTestimonials } = useTestimonials();
  
  // Use CMS data or fallback
  const testimonials = cmsTestimonials && cmsTestimonials.length > 0 
    ? cmsTestimonials.map(t => ({
        name: t.name,
        location: t.location,
        rating: t.rating,
        text: t.text,
        image: getAssetUrl(t.image) || "/placeholder.svg",
        service: t.service
      }))
    : FALLBACK_TESTIMONIALS;

  return (
    <section className="py-16 sm:py-20 bg-secondary/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-prata font-bold text-foreground mb-4">
            What Users Say About Strandly
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Real stories from satisfied customers who found their perfect hair specialists
          </p>
        </div>

        <Carousel
          opts={{
            align: "start",
            loop: true,
          }}
          className="w-full max-w-4xl mx-auto"
        >
          <CarouselContent>
            {testimonials.map((testimonial, index) => (
              <CarouselItem key={index} className="md:basis-1/2">
                <div className="p-1 h-full">
                  <Card className="border-0 bg-cocoa-brown text-warm-white shadow-soft hover:shadow-warm transition-all duration-300 h-full">
                    <CardContent className="p-8 relative flex flex-col justify-between h-full">
                      <div>
                        {/* Quote Icon */}
                        <div className="absolute top-6 right-6">
                          <Quote className="h-8 w-8 text-warm-white/30" />
                        </div>
                        
                        {/* Rating */}
                        <div className="flex items-center mb-4">
                          {[...Array(testimonial.rating)].map((_, i) => (
                            <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                          ))}
                        </div>
                        
                        {/* Testimonial Text */}
                        <blockquote className="text-warm-white/90 leading-relaxed mb-6 text-lg">
                          "{testimonial.text}"
                        </blockquote>
                      </div>
                      
                      {/* Author Info */}
                      <div className="flex items-center mt-auto">
                        <img
                          src={testimonial.image}
                          alt={testimonial.name}
                          className="w-12 h-12 rounded-full object-cover mr-4"
                        />
                        <div>
                          <div className="font-semibold text-warm-white">
                            {testimonial.name}
                          </div>
                          <div className="text-sm text-warm-white/80">
                            {testimonial.location} • {testimonial.service}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden sm:flex" />
          <CarouselNext className="hidden sm:flex" />
        </Carousel>
      </div>
    </section>
  );
};