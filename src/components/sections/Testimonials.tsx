import { Card, CardContent } from "@/components/ui/card";
import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Sarah Adebayo",
    location: "Berlin",
    rating: 5,
    text: "I finally found a stylist who truly understands my hair texture. The braiding work was absolutely stunning and lasted for months. Strandly made it so easy to find exactly what I needed.",
    image: "https://images.unsplash.com/photo-1494790108755-2616b056b3e5?w=80&h=80&fit=crop&crop=face",
    service: "Box Braids"
  },
  {
    name: "Amara Okoye",
    location: "Munich",
    rating: 5,
    text: "The wig installation was flawless! My stylist took time to understand exactly what I wanted and delivered beyond my expectations. I've never felt more confident with my hair.",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop&crop=face",
    service: "Wig Installation"
  }
];

export const Testimonials = () => {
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="border-0 bg-strandly-brown text-warm-white shadow-soft hover:shadow-warm transition-all duration-300">
              <CardContent className="p-8 relative">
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
                
                {/* Author Info */}
                <div className="flex items-center">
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
          ))}
        </div>
      </div>
    </section>
  );
};