import { logger } from '@/utils/logger';

import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Euro, Award, Users, CheckCircle, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

import type { Service } from "@/components/booking/BookingModal";
import { Badge } from "./badge";
import BookingButton from "@/components/booking/BookingButton";
import { useFavorites } from "@/hooks/useFavorites";
import logoImage from "@/assets/strandly-logo.png";

export interface Stylist {
  id: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  profile?: {
    first_name?: string;
    last_name?: string;
    avatar?: string;
  };
  business_name?: string;
  headline?: string;
  location?: string;
  rating?: number;
  total_reviews?: number;
  image?: string;
  isTopRated?: boolean;
  isFavorite?: boolean;
  isBusiness?: boolean;
  isOnline?: boolean;
  services?: Service[];
  experience?: string;
  priceRange?: string;
  specialties?: string[];
  tags?: string[];
  bio?: string;
  distance?: number;
  distanceText?: string;
  years_experience?: number;
  total_bookings?: number;
  is_verified?: boolean;
  // Additional properties used in components
  social_whatsapp?: string;
  social_facebook?: string;
  social_instagram?: string;
  social_website?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  stylist_profile_picture_url?: string;
  location_city?: string;
  location_country?: string;
  location_postal_code?: string;
  availability?: any;
  is_featured?: boolean;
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
    const { toggleFavorite, isFavorited, isToggling } = useFavorites();

    logger.debug(`🃏 StylistCard mounting for: ${stylist.name} (ID: ${stylist.id})`);
    logger.debug(`📍 Stylist location data:`, {
      city: stylist.location_city,
      postal_code: stylist.location_postal_code,
      location: stylist.location
    });

    const handleToggleFavorite = async (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      
      logger.debug('🔍 Favorite button clicked for stylist:', stylist.id);
      
      try {
        if (onToggleFavorite) {
          onToggleFavorite(String(stylist.id));
        } else {
          await toggleFavorite(String(stylist.id));
        }
      } catch (error) {
        logger.error('❌ Failed to toggle favorite:', error);
      }
    };

    // Clean up the display name - remove "studio" and use proper name
    let displayName = stylist.business_name || stylist.name || (stylist.profile ? 
      `${stylist.profile.first_name || ''} ${stylist.profile.last_name || ''}`.trim() : 
      `Stylist ${stylist.id}`
    );
    
    // Remove "studio" from the name if it exists
    if (displayName && displayName.toLowerCase().includes('studio')) {
      displayName = displayName.replace(/\s*studio\s*/gi, '').trim();
    }

    const isFavoritedState = isFavorited(String(stylist.id));
    const isTogglingState = isToggling === String(stylist.id);

    return (
      <div
        ref={ref}
        className={cn(
          "group relative bg-card rounded-3xl border border-border/30 shadow-soft hover:shadow-elegant transition-elegant overflow-hidden",
          "hover:scale-[1.02] hover:border-strandly-gold hover:border-2",
          "min-w-[280px] max-w-[400px] w-full",
          className
        )}
        onClick={() => navigate(`/stylists/${stylist.id}`)}
        {...props}
      >
        {/* Image Container */}
        <div className="relative h-64 w-full overflow-hidden">
          {stylist.image && stylist.image.trim() ? (
            <>
              <img
                src={stylist.image}
                alt={`${stylist.name || `Stylist ${stylist.id}`} - Professional Stylist`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 rounded-t-3xl"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                  if (nextElement) {
                    nextElement.style.display = 'flex';
                  }
                }}
              />
              <div className="w-full h-full bg-gradient-to-br from-warm-white to-warm-beige items-center justify-center hidden">
                <div className="text-center text-muted-foreground">
                  <div className="w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-2">
                    <img src={logoImage} alt="Stylist" className="w-12 h-12 object-contain" />
                  </div>
                  <p className="font-body text-sm">Stylist Photo</p>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-warm-white to-warm-beige flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <div className="w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-2">
                  <img src={logoImage} alt="Stylist" className="w-12 h-12 object-contain" />
                </div>
                <p className="font-body text-sm">Stylist Photo</p>
              </div>
            </div>
          )}
          
          {/* Business Badge */}
          {stylist.isBusiness && (
            <div className="absolute top-3 left-3">
              <Badge 
                variant="default" 
                className="bg-strandly-brown text-white font-semibold text-xs px-2 py-1 shadow-soft"
              >
                BUSINESS
              </Badge>
            </div>
          )}

          {/* Top Rated Badge */}
          {showTopRatedBadge && stylist.isTopRated && !stylist.isBusiness && (
            <div className="absolute top-3 left-3">
              <Badge 
                variant="default" 
                className="bg-primary text-primary-foreground font-semibold text-xs px-2 py-1 shadow-soft"
              >
                Top Rated
              </Badge>
            </div>
          )}

          {/* Online Status */}
          {stylist.isOnline && (
            <div className="absolute top-3 left-3">
              <Badge 
                variant="default" 
                className="bg-green-500 text-white font-semibold text-xs px-2 py-1 shadow-soft flex items-center gap-1"
              >
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                Online
              </Badge>
            </div>
          )}

          {/* Favorite Button */}
          {showFavoriteButton && (
            <button
              onClick={handleToggleFavorite}
              disabled={isTogglingState}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white transition-smooth shadow-soft hover:shadow-elegant disabled:opacity-50 cursor-pointer"
              aria-label={isFavoritedState ? "Remove from favorites" : "Add to favorites"}
            >
              {isTogglingState ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Heart
                  className={cn(
                    "w-4 h-4 transition-colors duration-200",
                    isFavoritedState 
                      ? "fill-pink-500 text-pink-500" 
                      : "text-gray-600 hover:text-pink-500"
                  )}
                />
              )}
            </button>
          )}

          {/* Location Badge - Bottom Right */}
          {(() => {
            const cityMatch = stylist.location?.match(/^([^,]+)/);
            const city = stylist.location_city || (cityMatch ? cityMatch[1] : '') || '';
            const country = stylist.location_country || '';
            const postalCode = stylist.location_postal_code || '';
            
            const getFlag = (c: string) => {
              const map: Record<string, string> = {
                'Germany': '🇩🇪', 'Deutschland': '🇩🇪', 'DE': '🇩🇪',
                'Kenya': '🇰🇪', 'KE': '🇰🇪',
                'Belgium': '🇧🇪', 'BE': '🇧🇪',
                'United Kingdom': '🇬🇧', 'UK': '🇬🇧', 'GB': '🇬🇧',
                'United States': '🇺🇸', 'US': '🇺🇸', 'USA': '🇺🇸',
                'France': '🇫🇷', 'FR': '🇫🇷',
                'Switzerland': '🇨🇭', 'CH': '🇨🇭',
                'Austria': '🇦🇹', 'AT': '🇦🇹'
              };
              return map[c] || (c.length === 2 ? c.toUpperCase() : '');
            };

            const flag = country ? getFlag(country) : '';
            
            if (!city && !country && !postalCode) return null;

            return (
              <div className="absolute bottom-3 right-3 z-10">
                <Badge 
                  variant="default" 
                  className="bg-white/95 backdrop-blur-sm text-[#3D2314] font-semibold text-xs px-2.5 py-1.5 shadow-md flex items-center gap-1.5 border border-[#6B3F1D]/10"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#6B3F1D]" />
                  <span>
                    {[city, postalCode].filter(Boolean).join(' ')}
                    {flag && (city || postalCode ? `, ${flag}` : flag)}
                  </span>
                </Badge>
              </div>
            );
          })()}

          {/* Dark Overlay on Hover */}
          <div className="absolute inset-0 bg-cocoa-brown/40 opacity-0 group-hover:opacity-100 transition-smooth rounded-t-3xl pointer-events-none" />
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          {/* Name and Rating */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="font-display text-xl font-semibold text-foreground truncate">
                {displayName}
              </h3>
              {stylist.headline && (
                <p className="text-sm font-medium text-strandly-brown font-body truncate mt-1">
                  {stylist.headline}
                </p>
              )}
            </div>
            {/* Commented out ratings section */}
            {/* {stylist.rating && (
              <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                <Star className="w-4 h-4 fill-cocoa-brown text-cocoa-brown" />
                <span className="text-sm font-medium text-cocoa-brown font-body">
                  {stylist.rating.toFixed(1)}
                </span>
                {stylist.total_reviews && (
                  <span className="text-xs text-muted-foreground font-body">
                    ({stylist.total_reviews})
                  </span>
                )}
              </div>
            )} */}
          </div>

          {/* Key Stats */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              {stylist.years_experience && (
                <div className="flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  <span className="font-body">{stylist.years_experience}+ years</span>
                </div>
              )}
              {stylist.total_bookings && stylist.total_bookings > 0 && (
                <div className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  <span className="font-body">{stylist.total_bookings} clients</span>
                </div>
              )}
            </div>
            {stylist.is_verified && (
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span className="font-body text-green-600">Verified</span>
              </div>
            )}
          </div>

          {/* Price Range */}
          {stylist.priceRange && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Euro className="w-3 h-3" />
              <span className="font-body">{stylist.priceRange}</span>
            </div>
          )}

          {/* Headline and Bio - Always show if available */}
          {(stylist.headline || stylist.bio) && (
            <div className="space-y-1">
              {stylist.headline && (
                <p className="text-sm font-body font-semibold text-strandly-brown line-clamp-1">
                  {stylist.headline}
                </p>
              )}
              {stylist.bio && (
                <p className="text-sm font-body text-muted-foreground line-clamp-2">
                  {stylist.bio}
                </p>
              )}
            </div>
          )}

          {/* Services/Specialties Badges */}
          {(() => {
            // Debug logging for services in StylistCard
            logger.debug('🏷️ StylistCard rendering:', {
              stylistId: stylist.id,
              stylistName: stylist.name,
              services: stylist.services,
              specialties: stylist.specialties,
              servicesLength: stylist.services?.length || 0,
              specialtiesLength: stylist.specialties?.length || 0
            });
            
            return (stylist.services && stylist.services.length > 0) || (stylist.specialties && stylist.specialties.length > 0);
          })() && (
            <div className="flex flex-wrap gap-2">
              {((stylist.specialties && stylist.specialties.length > 0) ? stylist.specialties : stylist.services || []).slice(0, 2).map((item, index) => {
                const serviceName = typeof item === 'string' ? item : (item?.name || 'Service');
                return (
                  <Badge 
                    key={index} 
                    variant="outline" 
                    className="font-body text-xs bg-strandly-brown text-white border-strandly-brown hover:bg-strandly-brown/90 transition-colors duration-200 px-3 py-1.5 rounded-full"
                  >
                    {serviceName}
                  </Badge>
                );
              })}
              {((stylist.specialties && stylist.specialties.length > 0) ? stylist.specialties : stylist.services || []).length > 2 && (
                <Badge 
                  variant="outline" 
                  className="font-body text-xs bg-warm-beige/50 text-cocoa-brown border-cocoa-brown/30 hover:bg-warm-beige/70 transition-colors duration-200 px-3 py-1.5 rounded-full"
                >
                  +{((stylist.specialties && stylist.specialties.length > 0) ? stylist.specialties : stylist.services || []).length - 2} more
                </Badge>
              )}
            </div>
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
