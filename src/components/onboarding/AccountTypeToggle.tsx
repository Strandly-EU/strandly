import React from 'react';
import { User, Building } from 'lucide-react';

interface AccountTypeToggleProps {
  value: 'individual' | 'business';
  onChange: (type: 'individual' | 'business') => void;
  className?: string;
}

export const AccountTypeToggle: React.FC<AccountTypeToggleProps> = ({ 
  value, 
  onChange, 
  className = '' 
}) => {
  return (
    <div className={`flex items-center justify-center space-x-2 sm:space-x-4 mb-6 sm:mb-8 ${className}`}>
      <div className="flex bg-strandly-brown/10 rounded-lg p-1 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => onChange('individual')}
          className={`px-3 sm:px-6 py-2 sm:py-3 rounded-md text-xs sm:text-sm font-medium transition-all duration-200 flex items-center flex-1 sm:flex-none justify-center ${
            value === 'individual'
              ? 'bg-strandly-brown text-white shadow-sm'
              : 'text-strandly-brown hover:bg-strandly-brown/5'
          }`}
        >
          <User className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
          <span className="hidden sm:inline">Individual Stylist</span>
          <span className="sm:hidden">Individual</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('business')}
          className={`px-3 sm:px-6 py-2 sm:py-3 rounded-md text-xs sm:text-sm font-medium transition-all duration-200 flex items-center flex-1 sm:flex-none justify-center ${
            value === 'business'
              ? 'bg-strandly-brown text-white shadow-sm'
              : 'text-strandly-brown hover:bg-strandly-brown/5'
          }`}
        >
          <Building className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
          <span className="hidden sm:inline">Business/Salon</span>
          <span className="sm:hidden">Business</span>
        </button>
      </div>
    </div>
  );
};
