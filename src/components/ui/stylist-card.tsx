import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Heart, MapPin, Star, Euro, Award } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Service } from "@/components/booking/BookingModal";
import { Badge } from "./badge";
import BookingButton from "@/components/booking/BookingButton";

export interface Stylist {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  profile?: {
    id?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    avatar?: string;
  };
  location?: string;
  rating?: number;
  image?: string;
  isTopRated?: boolean;
  isFavorite?: boolean;
  services?: Service[];
  experience?: string;
  priceRange?: string;
  specialties?: string[];
  tags?: string[];
  bio?: string;
  distance?: number;
  distanceText?: string;
  availability?: {
    [key: string]: { start: string; end: string; } | 'closed';
  };
  social_whatsapp?: string;
  social_instagram?: string;
  social_facebook?: string;
  social_website?: string;
  booking_url?: string;
}

export interface StylistCardProps {
  stylist: Stylist;
  onBookNow?: (stylist: Stylist) => void;
  onToggleFavorite?: (stylistId: string) => void;
  className?: string;
  showFavoriteButton?: boolean;
  showTopRatedBadge?: boolean;
}

const StylistCard = React.forwardRef<HTMLDivElement, StylistCardProps>(
  ({ 
    stylist, 
    onBookNow, 
    onToggleFavorite, 
    className,
    showFavoriteButton = true,
    showTopRatedBadge = true,
    ...props 
  }, ref) => {
    const navigate = useNavigate();
    
    // Debug the stylist data
    console.log(`StylistCard received data for ${stylist.id}:`, {
      name: stylist.name,
      first_name: stylist.first_name,
      last_name: stylist.last_name,
      profile: stylist.profile,
      image: stylist.image,
      rating: stylist.rating,
      location: stylist.location
    });

    // const handleBookNow = () => {
    //   onBookNow?.(stylist);
    // };

    const handleToggleFavorite = (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleFavorite?.(String(stylist.id));
    };

    return (
      <div
        ref={ref}
        className={cn(
          "group relative bg-card rounded-3xl border border-border/30 shadow-soft hover:shadow-elegant transition-elegant overflow-hidden",
          "hover:scale-[1.02] hover:border-strandly-gold hover:border-2",
          className
        )}
        onClick={() => navigate(`/stylists/${stylist.id}`)}
        {...props}
      >
        {/* Image Container */}
        <div className="relative h-64 w-full overflow-hidden">
          {stylist.image && stylist.image.trim() && stylist.image !== 'null' && stylist.image !== 'undefined' ? (
            <>
              <img
                src={stylist.image}
                alt={`${stylist.name || `Stylist ${stylist.id}`} - Professional Stylist`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 rounded-t-3xl"
                onError={(e) => {
                  console.log(`Image failed to load for stylist ${stylist.id}:`, stylist.image);
                  e.currentTarget.style.display = 'none';
                  const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                  if (nextElement) {
                    nextElement.style.display = 'flex';
                  }
                }}
                onLoad={() => {
                  console.log(`Image loaded successfully for stylist ${stylist.id}:`, stylist.image);
                }}
              />
              <div className="w-full h-full bg-gradient-to-br from-warm-white to-warm-beige flex items-center justify-center hidden">
                <div className="text-center text-muted-foreground">
                  <div className="w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-2xl font-display text-cocoa-brown">S</span>
                  </div>
                  <p className="font-body text-sm">Stylist Photo</p>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-warm-white to-warm-beige flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <div className="w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-2">
                  <span className="text-2xl font-display text-cocoa-brown">S</span>
                </div>
                <p className="font-body text-sm">Stylist Photo</p>
              </div>
            </div>
          )}
          
          {/* Top Rated Badge */}
          {showTopRatedBadge && stylist.isTopRated && (
            <div className="absolute top-3 left-3">
              <Badge 
                variant="default" 
                className="bg-primary text-primary-foreground font-semibold text-xs px-2 py-1 shadow-soft"
              >
                Top Rated
              </Badge>
            </div>
          )}

          {/* Favorite Button */}
          {showFavoriteButton && (
            <button
              onClick={handleToggleFavorite}
              className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white transition-smooth shadow-soft hover:shadow-elegant"
              aria-label={stylist.isFavorite ? "Remove from favorites" : "Add to favorites"}
            >
              <Heart
                className={cn(
                  "w-4 h-4 transition-colors duration-200",
                  stylist.isFavorite 
                    ? "fill-red-500 text-red-500" 
                    : "text-gray-600 hover:text-red-500"
                )}
              />
            </button>
          )}

          {/* Dark Overlay on Hover */}
          <div className="absolute inset-0 bg-cocoa-brown/40 opacity-0 group-hover:opacity-100 transition-smooth rounded-t-3xl" />
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          {/* Name and Rating */}
          <div className="flex items-start justify-between">
            <h3 className="font-display text-xl font-semibold text-foreground truncate flex-1">
              {stylist.name || (stylist.first_name && stylist.last_name ? 
                `${stylist.first_name} ${stylist.last_name}` : 
                stylist.first_name || stylist.last_name || `Stylist ${stylist.id}`
              )}
            </h3>
            {stylist.rating && (
              <div className="flex items-center gap-1 ml-2">
                <Star className="w-4 h-4 fill-cocoa-brown text-cocoa-brown" />
                <span className="text-sm font-medium text-cocoa-brown font-body">
                  {stylist.rating.toFixed(1)}
                </span>
              </div>
            )}
          </div>

          {/* Location and Distance */}
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm truncate font-body">{stylist.location}</span>
            {stylist.distanceText && (
              <span className="text-xs bg-cocoa-brown/10 text-cocoa-brown px-2 py-1 rounded-full ml-2">
                {stylist.distanceText} away
              </span>
            )}
          </div>

          {/* Experience and Price Range */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            {stylist.experience && (
              <div className="flex items-center gap-1">
                <Award className="w-3 h-3" />
                <span className="font-body">{stylist.experience}</span>
              </div>
            )}
            {stylist.priceRange && (
              <div className="flex items-center gap-1">
                <Euro className="w-3 h-3" />
                <span className="font-body">{stylist.priceRange}</span>
              </div>
            )}
          </div>

          {/* Services/Specialties */}
          {stylist.services && stylist.services.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {stylist.services.slice(0, 3).map((service, index) => (
                  <Badge key={index} variant="outline" className="font-body text-xs">
                    {typeof service === 'string' ? service : service.name}
                  </Badge>
                ))}
                {stylist.services.length > 3 && (
                  <Badge variant="outline" className="font-body text-xs">
                    +{stylist.services.length - 3} more
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Tags */}
          {stylist.tags && stylist.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {stylist.tags.slice(0, 2).map((tag, index) => (
                <Badge key={index} variant="secondary" className="font-body text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* Bio Preview */}
          {stylist.bio && (
            <p className="font-body text-xs text-muted-foreground line-clamp-2">
              {stylist.bio}
            </p>
          )}

          {/* Book Now Button */}
          <div className="pt-3">
            <BookingButton
              stylist={stylist}
              className="w-full"
              size="sm"
              showIcon={true}
            />
          </div>
        </div>
      </div>
    );
  }
);

StylistCard.displayName = "StylistCard";

export { StylistCard };
