import { logger } from '@/utils/logger';

import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, X, User, ChevronDown, ChevronUp, Clock, Phone, Instagram, Globe, Target } from "lucide-react";
import { getDirectusAssetUrl } from "@/lib/directus-blog";
import { MapThemeToggle } from "@/components/map/MapThemeToggle";
import { MapTheme, getDefaultTheme, getMapTypeId } from "@/lib/mapThemes";
import { useLocation } from "@/hooks/use-location";
import { type StylistWithDistance, calculateDistances } from "@/lib/geolocation";
import { ServiceAreaOverlay, generateServiceAreas } from "@/components/map/ServiceAreaOverlay";
import { cn } from "@/lib/utils";
import { StylistWithProfileData } from "@/lib/simple-directus-api";

const containerStyle = {
  width: '100%',
  height: '100%'
};

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const LIBRARIES: ("places" | "geocoding")[] = ['places', 'geocoding'];

if (!API_KEY) {
  logger.error("❌ Google Maps API key not found. Please set VITE_GOOGLE_MAPS_API_KEY environment variable.");
}

logger.debug("🔑 StylistMap - API Key configured:", !!API_KEY);

interface StylistMapProps {
  stylists?: StylistWithProfileData[];
  isLoading?: boolean;
  isError?: boolean;
}

export const StylistMap = ({ stylists = [], isLoading = false, isError = false }: StylistMapProps) => {
  const navigate = useNavigate();
  const [selectedStylist, setSelectedStylist] = useState<number | null>(null);
  const [expandedCard, setExpandedCard] = useState<number | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [currentTheme, setCurrentTheme] = useState<MapTheme>(getDefaultTheme());
  const [showServiceAreas, setShowServiceAreas] = useState(false);
  const { userLocation } = useLocation();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  
  useEffect(() => {
    if (stylists.length > 0) {
      logger.debug("🗺️ StylistMap - Stylist locations:", stylists.map((s: any) => ({
        id: s.stylist.id,
        name: s.stylist.business_name,
        lat: s.stylist.location_latitude,
        lng: s.stylist.location_longitude,
        address: s.stylist.location_address
      })));
    }
  }, [stylists]);

  // Calculate distances when stylists and location are available
  useEffect(() => {
    if (stylists.length > 0 && userLocation) {
      const stylistLocations = stylists
        .filter((s: any) => s.stylist.location_latitude && s.stylist.location_longitude)
        .map((s: any) => ({
          id: s.stylist.id,
          latitude: parseFloat(s.stylist.location_latitude),
          longitude: parseFloat(s.stylist.location_longitude),
          name: s.stylist.business_name || `${s.profile.first_name} ${s.profile.last_name}`.trim(),
          city: s.stylist.location_city,
          country: s.stylist.location_country,
        }));

      const stylistsWithDistances = calculateDistances(stylistLocations, userLocation);
      setStylistsWithDistance(stylistsWithDistances);
      logger.debug("📍 Stylists with distances:", stylistsWithDistances);
    }
  }, [stylists, userLocation]);

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: API_KEY,
    libraries: LIBRARIES
  });

  useEffect(() => {
    if (loadError) {
      logger.error("🗺️ Google Maps load error:", loadError);
    }
  }, [loadError]);

  const onLoad = useCallback(function callback(map: google.maps.Map) {
    setMap(map);
  }, []);

  const onUnmount = useCallback(function callback() {
    setMap(null);
  }, []);

  // Apply custom styling to map controls
  useEffect(() => {
    if (map) {
      // Add custom CSS for map controls
      const style = document.createElement('style');
      style.textContent = `
        .gm-style .gm-style-iw-c {
          border-radius: 12px !important;
          box-shadow: 0 8px 32px rgba(75, 46, 43, 0.15) !important;
        }
        
        .gm-style .gm-style-iw-tc::after {
          background: #F5E6D3 !important;
        }
        
        .gm-style .gm-style-iw-d {
          border-radius: 12px !important;
        }
        
        .gm-style .gm-control-active {
          background-color: #C9A66B !important;
          border-radius: 8px !important;
          box-shadow: 0 2px 8px rgba(75, 46, 43, 0.2) !important;
        }
        
        .gm-style .gm-control-active:hover {
          background-color: #B8965A !important;
        }
        
        .gm-style .gm-control-active img {
          filter: brightness(0) invert(1) !important;
        }
        
        .gm-style .gm-style-iw {
          border-radius: 12px !important;
        }
        
        .gm-style .gm-style-iw-t {
          border-radius: 12px !important;
        }
        
        /* Custom zoom control styling - transparent background */
        .gm-style .gm-control-active {
          background: transparent !important;
          border: none !important;
          border-radius: 8px !important;
          box-shadow: none !important;
          transition: all 0.3s ease !important;
          width: 40px !important;
          height: 40px !important;
        }
        
        .gm-style .gm-control-active:hover {
          background: rgba(201, 166, 107, 0.1) !important;
          transform: translateY(-1px) !important;
        }
        
        .gm-style .gm-control-active:active {
          transform: translateY(0) !important;
        }
        
        .gm-style .gm-control-active img {
          filter: sepia(1) saturate(2) hue-rotate(30deg) brightness(0.8) !important;
          width: 20px !important;
          height: 20px !important;
        }
        
        /* Map container styling */
        .gm-style {
          border-radius: 12px !important;
          overflow: hidden !important;
        }
        
        /* Info window content styling */
        .gm-style .gm-style-iw-c {
          background: #F5E6D3 !important;
          border: 2px solid #C9A66B !important;
          color: #4B2E2B !important;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
        }
        
        .gm-style .gm-style-iw-d {
          color: #4B2E2B !important;
        }
        
        /* Hide any remaining fullscreen controls */
        .gm-style .gm-fullscreen-control {
          display: none !important;
        }
        
        .gm-style .gm-fullscreen-control-button {
          display: none !important;
        }
        
        /* Hide any other unwanted controls */
        .gm-style .gm-style-cc {
          display: none !important;
        }
      `;
      document.head.appendChild(style);
      
      return () => {
        document.head.removeChild(style);
      };
    }
  }, [map]);

  const handleThemeChange = useCallback((theme: MapTheme) => {
    setCurrentTheme(theme);
    if (map) {
      const mapTypeId = getMapTypeId(theme.mapTypeId);
      if (mapTypeId) {
        map.setMapTypeId(mapTypeId);
      }
      if (theme.styles) {
        map.setOptions({ styles: theme.styles });
      }
    }
  }, [map]);

  const handleViewProfile = useCallback((stylistId: number) => {
    navigate(`/stylists/${stylistId}`);
  }, [navigate]);

  const handleBookNow = useCallback((stylistId: number) => {
    // Both buttons navigate to the profile page
    navigate(`/stylists/${stylistId}`);
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="h-[600px] flex items-center justify-center bg-muted rounded-lg">
        <p className="text-muted-foreground">Loading stylists...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="h-[600px] flex items-center justify-center bg-muted rounded-lg">
        <p className="text-destructive">Error loading stylists.</p>
      </div>
    );
  }

  if (loadError) {
    logger.error("🗺️ Google Maps load error:", loadError);
    return (
      <div className="h-[600px] flex items-center justify-center bg-muted rounded-lg">
        <div className="text-center">
          <p className="text-destructive mb-2">Failed to load Google Maps</p>
          <p className="text-sm text-muted-foreground">
            {loadError.message?.includes('BillingNotEnabled') 
              ? 'Google Maps billing not enabled. Please contact support.'
              : 'Please check your internet connection and try again.'
            }
          </p>
        </div>
      </div>
    );
  }

  // Additional check to ensure Google Maps is fully loaded
  if (!isLoaded || !window.google?.maps) {
    return (
      <div className="h-[600px] flex items-center justify-center bg-muted rounded-lg">
        <p className="text-muted-foreground">Loading Google Maps...</p>
      </div>
    );
  }

  return isLoaded ? (
    <div className="h-[600px] relative rounded-lg overflow-hidden">
      {/* Map Theme Toggle */}
      <div className="absolute top-4 left-4 z-10">
        <MapThemeToggle 
          currentTheme={currentTheme}
          onThemeChange={handleThemeChange}
        />
      </div>

      {/* Service Area Toggle */}
      <div className="absolute top-4 right-4 z-10">
        <Button
          variant={showServiceAreas ? "default" : "secondary"}
          size="sm"
          onClick={() => setShowServiceAreas(!showServiceAreas)}
          className={cn(
            "bg-[#F5E6D3]/80 backdrop-blur-sm border-[#4B2E2B]/20",
            showServiceAreas && "bg-[#4B2E2B] text-[#F5E6D3] hover:bg-[#4B2E2B]/90"
          )}
        >
          <Target className="h-4 w-4 mr-2" />
          {showServiceAreas ? 'Hide' : 'Show'} Service Areas
        </Button>
      </div>

      {/* Results Count */}
      {stylists.length > 0 && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10">
          <Badge className="bg-[#4B2E2B]/90 text-[#F5E6D3] px-3 py-1">
            Showing {stylists.length} stylist{stylists.length !== 1 ? 's' : ''}
          </Badge>
        </div>
      )}

      <div className="relative h-full">
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={{ lat: 50.0, lng: 5.0 }}
          zoom={6}
          onLoad={onLoad}
          onUnmount={onUnmount}
          mapTypeId={getMapTypeId(currentTheme.mapTypeId)}
          options={{
            styles: currentTheme.styles || [
              {
                "featureType": "poi",
                "stylers": [
                  { "visibility": "off" }
                ]
              },
              {
                "featureType": "road",
                "elementType": "labels",
                "stylers": [
                  { "visibility": "off" }
                ]
              }
            ],
            disableDefaultUI: false,
            zoomControl: true,
            zoomControlOptions: {
              position: google.maps.ControlPosition.BOTTOM_RIGHT
            },
            mapTypeControl: false,
            scaleControl: false,
            streetViewControl: false,
            rotateControl: false,
            fullscreenControl: false,
            panControl: false,
            gestureHandling: 'greedy'
          }}
        >
          {/* Service Area Overlay */}
          <ServiceAreaOverlay
            serviceAreas={generateServiceAreas(stylists.map(s => ({
              ...s.stylist,
              // Ensure required fields are present for generateServiceAreas
              location_latitude: s.stylist.location_latitude,
              location_longitude: s.stylist.location_longitude,
              service_radius_km: s.stylist.service_radius_km,
              service_postal_codes: s.stylist.service_postal_codes
            })))}
            visible={showServiceAreas}
            onAreaClick={(stylistId) => setSelectedStylist(Number(stylistId))}
          />

          {/* Stylist Markers */}
         {stylists && stylists.map((stylist: any) => {
          // Use stylist coordinates if available, otherwise use default London coordinates
          const lat = parseFloat(String(stylist.stylist.location_latitude)) || 51.5074;
          const lng = parseFloat(String(stylist.stylist.location_longitude)) || -0.1278;
          
          // Create marker icon only when Google Maps is loaded
          const markerIcon = window.google?.maps ? {
            url: '/new-strandly-marker.svg',
            scaledSize: new window.google.maps.Size(90, 90),
            anchor: new window.google.maps.Point(45, 90)
          } : undefined;
          
          return (
            <Marker
              key={stylist.stylist.id}
              position={{ lat, lng }}
              onClick={() => setSelectedStylist(selectedStylist === stylist.stylist.id ? null : stylist.stylist.id)}
              title={stylist.stylist.business_name || `${stylist.profile.first_name} ${stylist.profile.last_name}`}
              icon={markerIcon}
            />
          );
        })}

        {selectedStylist && stylists && (() => {
            const stylist = stylists.find((s: any) => s.stylist.id === selectedStylist);
            if (!stylist) return null;
            
            // Get stylist name from direct fields
            const stylistName = stylist.stylist.business_name || `${stylist.profile.first_name || ''} ${stylist.profile.last_name || ''}`.trim() || 'Professional Stylist';
            
            // Get profile image or create fallback
            const profileImage = getDirectusAssetUrl(stylist.profile?.avatar);
            const hasProfileImage = profileImage && profileImage !== 'null' && profileImage !== '';
            
            // Get location info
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
              return map[c] || c.substring(0, 2).toUpperCase();
            };

            const city = stylist.stylist.location_city;
            const country = stylist.stylist.location_country;
            const postalCode = stylist.stylist.location_postal_code;
            
            const flag = country ? getFlag(country) : '';
            const mainPart = [city, postalCode].filter(Boolean).join(' ');
            const location = mainPart 
              ? (flag ? `${mainPart}, ${flag}` : mainPart)
              : (flag || undefined);
            
            // Get specialties/skills
            const specialties = stylist.stylist.badges && stylist.stylist.badges.length > 0 
              ? stylist.stylist.badges.slice(0, 3).join(', ')
              : 'Hair Styling';
            
            // Get rating
            const rating = stylist.stylist.ratings || 4.5;
            const reviewCount = stylist.stylist.total_reviews || 0;
            
            // Check if card is expanded
            const isExpanded = expandedCard === stylist.stylist.id;
            
            return (
              <Card className="absolute bottom-4 left-1/2 transform -translate-x-1/2 w-full max-w-lg mx-4 bg-[#F5E6D3]/95 backdrop-blur-[20px] border-[#C9A66B]/30 shadow-[0_12px_40px_rgba(75,46,43,0.15),inset_0_1px_0_rgba(255,255,255,0.2)] rounded-2xl overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    {/* Profile Image or Elegant Fallback */}
                    <div className="relative">
                      {hasProfileImage ? (
                        <img
                          src={profileImage}
                          alt={stylistName}
                          className="w-20 h-20 rounded-2xl object-cover border-2 border-[#4B2E2B]/20 shadow-lg"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                            if (nextElement) {
                              nextElement.style.display = 'flex';
                            }
                          }}
                        />
                      ) : null}
                      <div 
                        className={`w-20 h-20 rounded-2xl border-2 border-[#4B2E2B]/20 shadow-lg bg-[#F5E6D3] flex items-center justify-center ${hasProfileImage ? 'hidden' : 'flex'}`}
                      >
                        <User className="w-8 h-8 text-[#4B2E2B]" />
                      </div>
                    </div>
                    
                    {/* Stylist Information */}
                    <div className="flex-1 min-w-0">
                      {/* Name and Rating */}
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-prata font-bold text-[#4B2E2B] text-lg mb-1 truncate">
                            {stylistName}
                          </h3>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`w-4 h-4 ${i < Math.floor(rating) ? 'text-[#4B2E2B] fill-current' : 'text-gray-300'}`} 
                                />
                              ))}
                            </div>
                            <span className="text-sm text-[#4B2E2B]/70 font-medium">
                              {rating.toFixed(1)} ({reviewCount} reviews)
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-[#4B2E2B] hover:text-[#4B2E2B]/70 p-1"
                          onClick={() => setSelectedStylist(null)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      {/* Specialties */}
                      <p className="text-sm text-[#4B2E2B]/80 mb-3 line-clamp-2">
                        {specialties}
                      </p>
                      
                      {/* Location and Distance */}
                      <div className="flex flex-col gap-2 mb-4">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4 text-[#4B2E2B]" />
                          <span className="text-sm text-[#4B2E2B]/70 font-medium">
                            {location}
                          </span>
                          {(() => {
                            const stylistWithDistance = stylistsWithDistance.find(s => s.id === stylist.stylist.id);
                            return stylistWithDistance ? (
                              <span className="text-xs bg-[#4B2E2B]/10 text-[#4B2E2B] px-2 py-1 rounded-full ml-2">
                                {stylistWithDistance.distanceText} away
                              </span>
                            ) : null;
                          })()}
                        </div>
                        {/* Service Area Info */}
                        {((stylist.stylist.service_postal_codes && stylist.stylist.service_postal_codes.length > 0) || stylist.stylist.service_radius_km) && (
                          <div className="flex items-center gap-1 text-xs text-[#4B2E2B]/60">
                            <Target className="w-3 h-3" />
                            {stylist.stylist.service_radius_km ? (
                              <span>Serves within {stylist.stylist.service_radius_km}km</span>
                            ) : (
                              <span>Serves {stylist.stylist.service_postal_codes?.length || 0} area{(stylist.stylist.service_postal_codes?.length || 0) > 1 ? 's' : ''}</span>
                            )}
                          </div>
                        )}
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex gap-3">
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="flex-1 bg-[#F5E6D3]/50 border-[#4B2E2B]/40 text-[#4B2E2B] hover:bg-[#E8D5B7]/80 hover:border-[#4B2E2B] rounded-xl font-medium transition-all duration-200"
                          onClick={() => handleViewProfile(stylist.stylist.id)}
                        >
                          View Profile
                        </Button>
                        <Button 
                          size="sm"
                          className="flex-1 bg-[#4B2E2B] hover:bg-[#4B2E2B]/90 text-[#F5E6D3] rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl"
                          onClick={() => handleBookNow(stylist.stylist.id)}
                        >
                          Book Now
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="px-2 text-[#4B2E2B] hover:text-[#4B2E2B]/70"
                          onClick={() => setExpandedCard(isExpanded ? null : stylist.stylist.id)}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                      </div>
                      
                      {/* Expanded Content */}
                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-[#4B2E2B]/20 animate-in slide-in-from-top-2 duration-200">
                          {/* Bio */}
                          {stylist.profile.bio && (
                            <div className="mb-4">
                              <h4 className="text-sm font-semibold text-[#4B2E2B] mb-2">About</h4>
                              <p className="text-sm text-[#4B2E2B]/80 leading-relaxed">
                                {stylist.profile.bio}
                              </p>
                            </div>
                          )}
                          
                          {/* Availability */}
                          {stylist.stylist.availability && (
                            <div className="mb-4">
                              <h4 className="text-sm font-semibold text-[#4B2E2B] mb-2 flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                Availability
                              </h4>
                              <div className="grid grid-cols-2 gap-1 text-xs">
                                {Object.entries(stylist.stylist.availability).map(([day, hours]) => (
                                  <div key={day} className="flex justify-between">
                                    <span className="capitalize text-[#4B2E2B]/70">{day}:</span>
                                    <span className="text-[#4B2E2B]/80">
                                      {typeof hours === 'object' && hours && 'start' in hours && 'end' in hours
                                        ? `${(hours as any).start}-${(hours as any).end}`
                                        : 'Closed'
                                      }
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {/* Social Links */}
                          <div className="mb-4">
                            <h4 className="text-sm font-semibold text-[#4B2E2B] mb-2">Connect</h4>
                            <div className="flex gap-2">
                              {stylist.stylist.social_instagram && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="p-2 text-[#4B2E2B] hover:text-[#4B2E2B]/70"
                                  onClick={() => window.open(stylist.stylist.social_instagram, '_blank')}
                                >
                                  <Instagram className="w-4 h-4" />
                                </Button>
                              )}
                              {stylist.stylist.social_website && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="p-2 text-[#4B2E2B] hover:text-[#4B2E2B]/70"
                                  onClick={() => window.open(stylist.stylist.social_website, '_blank')}
                                >
                                  <Globe className="w-4 h-4" />
                                </Button>
                              )}
                              {stylist.stylist.social_whatsapp && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="p-2 text-[#4B2E2B] hover:text-[#4B2E2B]/70"
                                  onClick={() => window.open(`https://wa.me/${stylist.stylist.social_whatsapp}`, '_blank')}
                                >
                                  <Phone className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                          
                          {/* Skills/Badges */}
                          {stylist.stylist.badges && stylist.stylist.badges.length > 0 && (
                            <div className="mb-4">
                              <h4 className="text-sm font-semibold text-[#4B2E2B] mb-2">Skills</h4>
                              <div className="flex flex-wrap gap-1">
                                {stylist.stylist.badges.slice(0, 5).map((skill: any, index: number) => (
                                  <Badge 
                                    key={index}
                                    variant="secondary" 
                                    className="text-xs bg-[#4B2E2B]/10 text-[#4B2E2B] border-[#4B2E2B]/20"
                                  >
                                    {skill}
                                  </Badge>
                                ))}
                                {stylist.stylist.badges.length > 5 && (
                                  <Badge 
                                    variant="secondary" 
                                    className="text-xs bg-[#4B2E2B]/10 text-[#4B2E2B] border-[#4B2E2B]/20"
                                  >
                                    +{stylist.stylist.badges.length - 5} more
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </GoogleMap>
        {/* Error overlay for billing issues */}

      </div>
    </div>
  ) : (
    <div className="h-[600px] flex items-center justify-center bg-muted rounded-lg">
      <p className="text-muted-foreground">Loading Google Maps...</p>
    </div>
  );
};
