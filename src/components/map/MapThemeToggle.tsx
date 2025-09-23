import React, { useState } from 'react';
import { ChevronDown, Sun, Moon, Map, Satellite, Mountain, Palette, Scroll, Circle, Building, Waves, TreePine, Sunrise } from 'lucide-react';
import { mapThemes, MapTheme } from '../../lib/mapThemes';

interface MapThemeToggleProps {
  currentTheme: any;
  onThemeChange: (theme: any) => void;
}

export const MapThemeToggle: React.FC<MapThemeToggleProps> = ({ currentTheme, onThemeChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  // Map theme IDs to Lucide icons
  const getThemeIcon = (themeId: string) => {
    switch (themeId) {
      case 'roadmap': return Map;
      case 'satellite': return Satellite;
      case 'hybrid': return Satellite;
      case 'terrain': return Mountain;
      case 'light': return Sun;
      case 'dark': return Moon;
      case 'beige': return Palette;
      case 'vintage': return Scroll;
      case 'monochrome': return Circle;
      case 'night': return Building;
      case 'ocean': return Waves;
      case 'forest': return TreePine;
      case 'sunset': return Sunrise;
      default: return Map;
    }
  };

  const currentThemeData = mapThemes.find(t => t.id === currentTheme?.id) || mapThemes[0];

  const CurrentIcon = getThemeIcon(currentThemeData.id);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 bg-white border border-cocoa-brown/20 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 min-w-[120px]"
      >
        <CurrentIcon className="h-4 w-4 text-cocoa-brown" />
        <span className="text-sm font-medium text-cocoa-brown">{currentThemeData.name}</span>
        <ChevronDown className={`h-4 w-4 text-cocoa-brown transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-full bg-white border border-cocoa-brown/20 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
          {mapThemes.map((theme) => {
            const Icon = getThemeIcon(theme.id);
            return (
              <button
                key={theme.id}
                onClick={() => {
                  onThemeChange({ id: theme.id, name: theme.name, mapTypeId: theme.mapTypeId, styles: theme.styles });
                  setIsOpen(false);
                }}
                className={`w-full flex items-center space-x-2 px-3 py-2 text-left hover:bg-cream transition-colors duration-200 first:rounded-t-lg last:rounded-b-lg ${
                  currentTheme?.id === theme.id ? 'bg-cream text-cocoa-brown' : 'text-cocoa-brown'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="text-sm font-medium">{theme.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};