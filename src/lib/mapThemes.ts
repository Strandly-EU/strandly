export interface MapTheme {
  id: string;
  name: string;
  icon: string;
  mapTypeId: string; // Use string instead of google.maps.MapTypeId
  styles?: google.maps.MapTypeStyle[];
}

export const mapThemes: MapTheme[] = [
  {
    id: 'roadmap',
    name: 'Roadmap',
    icon: '🗺️',
    mapTypeId: 'roadmap'
  },
  {
    id: 'satellite',
    name: 'Satellite',
    icon: '🛰️',
    mapTypeId: 'satellite'
  },
  {
    id: 'hybrid',
    name: 'Hybrid',
    icon: '🛰️🗺️',
    mapTypeId: 'hybrid'
  },
  {
    id: 'terrain',
    name: 'Terrain',
    icon: '🏔️',
    mapTypeId: 'terrain'
  },
  {
    id: 'light',
    name: 'Light',
    icon: '☀️',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#ffffff' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#e6f3ff' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#f8f9fa' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#333333' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#ffffff' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#f0f0f0' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#ffffff' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#333333' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#ffffff' }]
      },
      {
        featureType: 'transit',
        elementType: 'geometry',
        stylers: [{ color: '#f0f0f0' }]
      },
      {
        featureType: 'transit',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#333333' }]
      },
      {
        featureType: 'administrative',
        elementType: 'geometry',
        stylers: [{ color: '#e0e0e0' }]
      },
      {
        featureType: 'administrative',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#333333' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'on' }]
      },
      {
        featureType: 'road',
        elementType: 'labels',
        stylers: [{ visibility: 'on' }]
      }
    ]
  },
  {
    id: 'dark',
    name: 'Dark',
    icon: '🌙',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#212121' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#2c2c2c' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#212121' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#757575' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#212121' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#181818' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#2c2c2c' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#8a8a8a' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#1e1e1e' }]
      },
      {
        featureType: 'transit',
        elementType: 'geometry',
        stylers: [{ color: '#2f2f2f' }]
      },
      {
        featureType: 'transit',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#757575' }]
      },
      {
        featureType: 'administrative',
        elementType: 'geometry',
        stylers: [{ color: '#757575' }]
      },
      {
        featureType: 'administrative',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#8a8a8a' }]
      }
    ]
  },
  {
    id: 'beige',
    name: 'Beige',
    icon: '🤎',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#F5E6D3' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#E8D5B7' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#F5E6D3' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#4B2E2B' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#F5E6D3' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#E8D5B7' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#F5E6D3' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#4B2E2B' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#F5E6D3' }]
      },
      {
        featureType: 'transit',
        elementType: 'geometry',
        stylers: [{ color: '#E8D5B7' }]
      },
      {
        featureType: 'transit',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#4B2E2B' }]
      },
      {
        featureType: 'administrative',
        elementType: 'geometry',
        stylers: [{ color: '#C9A66B' }]
      },
      {
        featureType: 'administrative',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#4B2E2B' }]
      }
    ]
  },
  {
    id: 'vintage',
    name: 'Vintage',
    icon: '📜',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#f2e6d3' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#d4c4a8' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#f2e6d3' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#8b4513' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#f2e6d3' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#d4c4a8' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#f2e6d3' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#8b4513' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#f2e6d3' }]
      }
    ]
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    icon: '⚫',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#f5f5f5' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#e0e0e0' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#f5f5f5' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#333333' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#f5f5f5' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#e0e0e0' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#f5f5f5' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#333333' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#f5f5f5' }]
      }
    ]
  },
  {
    id: 'night',
    name: 'Night',
    icon: '🌃',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#1a1a1a' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#0d0d0d' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#1a1a1a' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#666666' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#1a1a1a' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#0d0d0d' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#2a2a2a' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#999999' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#1a1a1a' }]
      }
    ]
  },
  {
    id: 'ocean',
    name: 'Ocean',
    icon: '🌊',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#e8f4fd' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#4a90e2' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#f0f8ff' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#2c3e50' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#ffffff' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#d1ecf1' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#ffffff' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#2c3e50' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#ffffff' }]
      }
    ]
  },
  {
    id: 'forest',
    name: 'Forest',
    icon: '🌲',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#f0f8e8' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#87ceeb' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#90ee90' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#2d5016' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#f0f8e8' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#98fb98' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#f5f5dc' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#2d5016' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#f0f8e8' }]
      }
    ]
  },
  {
    id: 'sunset',
    name: 'Sunset',
    icon: '🌅',
    mapTypeId: 'roadmap',
    styles: [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#fff5e6' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#ffa500' }]
      },
      {
        featureType: 'landscape',
        elementType: 'geometry',
        stylers: [{ color: '#ffe4b5' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#8b4513' }]
      },
      {
        featureType: 'poi',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#fff5e6' }]
      },
      {
        featureType: 'poi',
        elementType: 'geometry',
        stylers: [{ color: '#ffd700' }]
      },
      {
        featureType: 'road',
        elementType: 'geometry.fill',
        stylers: [{ color: '#fff8dc' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#8b4513' }]
      },
      {
        featureType: 'road',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#fff5e6' }]
      }
    ]
  }
];

export const getDefaultTheme = (): MapTheme => mapThemes[3]; // Terrain
export const getThemeById = (id: string): MapTheme | undefined => 
  mapThemes.find(theme => theme.id === id);

// Helper function to convert string mapTypeId to Google Maps enum
export const getMapTypeId = (mapTypeId: string): google.maps.MapTypeId | undefined => {
  if (typeof window === 'undefined' || !window.google?.maps) {
    return undefined;
  }
  
  switch (mapTypeId) {
    case 'roadmap':
      return window.google.maps.MapTypeId.ROADMAP;
    case 'satellite':
      return window.google.maps.MapTypeId.SATELLITE;
    case 'hybrid':
      return window.google.maps.MapTypeId.HYBRID;
    case 'terrain':
      return window.google.maps.MapTypeId.TERRAIN;
    default:
      return window.google.maps.MapTypeId.ROADMAP;
  }
};
