import React from 'react';
import { User, Scissors } from 'lucide-react';

interface UserTypeToggleProps {
  value: 'client' | 'stylist';
  onChange: (type: 'client' | 'stylist') => void;
  className?: string;
}

export const UserTypeToggle: React.FC<UserTypeToggleProps> = ({ 
  value, 
  onChange, 
  className = '' 
}) => {
  return (
    <div className={`flex items-center justify-center space-x-2 sm:space-x-4 mb-6 sm:mb-8 ${className}`}>
      <div className="flex bg-strandly-brown/10 rounded-lg p-1 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => onChange('client')}
          className={`px-3 sm:px-6 py-2 sm:py-3 rounded-md text-xs sm:text-sm font-medium transition-all duration-200 flex items-center flex-1 sm:flex-none justify-center ${
            value === 'client'
              ? 'bg-strandly-brown text-white shadow-sm'
              : 'text-strandly-brown hover:bg-strandly-brown/5'
          }`}
        >
          <User className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
          <span className="hidden sm:inline">Client</span>
          <span className="sm:hidden">Client</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('stylist')}
          className={`px-3 sm:px-6 py-2 sm:py-3 rounded-md text-xs sm:text-sm font-medium transition-all duration-200 flex items-center flex-1 sm:flex-none justify-center ${
            value === 'stylist'
              ? 'bg-strandly-brown text-white shadow-sm'
              : 'text-strandly-brown hover:bg-strandly-brown/5'
          }`}
        >
          <Scissors className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
          <span className="hidden sm:inline">Stylist</span>
          <span className="sm:hidden">Stylist</span>
        </button>
      </div>
    </div>
  );
};

