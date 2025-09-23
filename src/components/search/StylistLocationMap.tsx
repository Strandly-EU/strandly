import React from 'react';

interface StylistLocationMapProps {
  stylist?: {
    id: number;
    name?: string;
    location?: string;
    latitude?: number;
    longitude?: number;
  };
}

export const StylistLocationMap: React.FC<StylistLocationMapProps> = ({ stylist }) => {
  return (
    <div className="w-full h-64 bg-gray-100 rounded-lg flex items-center justify-center">
      <div className="text-center">
        <div className="text-gray-500 mb-2">📍</div>
        <p className="text-gray-600">
          {stylist?.location || 'Location map will be displayed here'}
        </p>
        {stylist?.latitude && stylist?.longitude && (
          <p className="text-sm text-gray-500 mt-1">
            Coordinates: {stylist.latitude}, {stylist.longitude}
          </p>
        )}
      </div>
    </div>
  );
};