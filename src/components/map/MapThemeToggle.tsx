import React from 'react';

interface MapThemeToggleProps {
  theme: 'light' | 'dark';
  onThemeChange: (theme: 'light' | 'dark') => void;
}

export const MapThemeToggle: React.FC<MapThemeToggleProps> = ({ theme, onThemeChange }) => {
  return (
    <div className="flex items-center space-x-2">
      <button
        onClick={() => onThemeChange('light')}
        className={`px-3 py-1 rounded text-sm ${
          theme === 'light' 
            ? 'bg-blue-500 text-white' 
            : 'bg-gray-200 text-gray-700'
        }`}
      >
        Light
      </button>
      <button
        onClick={() => onThemeChange('dark')}
        className={`px-3 py-1 rounded text-sm ${
          theme === 'dark' 
            ? 'bg-blue-500 text-white' 
            : 'bg-gray-200 text-gray-700'
        }`}
      >
        Dark
      </button>
    </div>
  );
};