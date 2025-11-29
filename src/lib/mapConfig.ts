/**
 * Shared Google Maps configuration for consistent styling across the application
 */

export const defaultMapOptions: google.maps.MapOptions = {
  mapTypeId: google.maps.MapTypeId.TERRAIN,
  disableDefaultUI: false,
  zoomControl: true,
  zoomControlOptions: {
    position: google.maps.ControlPosition.RIGHT_BOTTOM
  },
  mapTypeControl: false,
  scaleControl: false,
  streetViewControl: false,
  rotateControl: false,
  fullscreenControl: true,
  panControl: false,
  gestureHandling: 'greedy',
  styles: [
    {
      featureType: "poi",
      stylers: [
        { visibility: "off" }
      ]
    },
    {
      featureType: "transit",
      stylers: [
        { visibility: "off" }
      ]
    }
  ]
};

/**
 * Get map options merged with any custom options
 */
export const getMapOptions = (customOptions?: Partial<google.maps.MapOptions>): google.maps.MapOptions => {
  return {
    ...defaultMapOptions,
    ...customOptions
  };
};
