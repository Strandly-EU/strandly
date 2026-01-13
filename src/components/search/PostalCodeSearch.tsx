import React, { useState, useRef, useEffect } from 'react';
import { Search, X, MapPin, History, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface PostalCodeSearchProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  suggestions?: string[];
  searchHistory?: string[];
  onClearHistory?: () => void;
  placeholder?: string;
  isLoading?: boolean;
  className?: string;
}

export const PostalCodeSearch: React.FC<PostalCodeSearchProps> = ({
  value,
  onChange,
  onClear,
  suggestions = [],
  searchHistory = [],
  onClearHistory,
  placeholder = 'Search by Postleitzahl...',
  isLoading = false,
  className
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter suggestions based on input
  const filteredSuggestions = suggestions.filter(code =>
    code.toUpperCase().includes(value.toUpperCase())
  ).slice(0, 8);

  // Show suggestions or history
  const displayItems = value.trim() === '' ? searchHistory : filteredSuggestions;
  const showDropdown = isFocused && showSuggestions && (displayItems.length > 0 || searchHistory.length > 0);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFocus = () => {
    setIsFocused(true);
    setShowSuggestions(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Delay to allow click on suggestions
    setTimeout(() => setShowSuggestions(false), 200);
  };

  const handleSelect = (code: string) => {
    onChange(code);
    setShowSuggestions(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowSuggestions(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B2E2B]/50" />
        <Input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="pl-10 pr-10 bg-[#F5E6D3]/80 border-[#4B2E2B]/20 text-[#4B2E2B] placeholder:text-[#4B2E2B]/50 focus:border-[#C9A66B] focus:ring-[#C9A66B]"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B2E2B]/50 animate-spin" />
        )}
        {!isLoading && value && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0 text-[#4B2E2B]/50 hover:text-[#4B2E2B] hover:bg-[#4B2E2B]/10"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Active Filter Badge */}
      {value && !showDropdown && (
        <div className="mt-2">
          <Badge 
            variant="secondary"
            className="bg-[#4B2E2B]/10 text-[#4B2E2B] border-[#4B2E2B]/20 hover:bg-[#4B2E2B]/20"
          >
            <MapPin className="h-3 w-3 mr-1" />
            Filtering by: {value}
            <button
              onClick={onClear}
              className="ml-2 hover:text-[#4B2E2B]/70"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        </div>
      )}

      {/* Suggestions Dropdown */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#F5E6D3] border border-[#4B2E2B]/20 rounded-xl shadow-lg max-h-64 overflow-y-auto z-50">
          {/* History Header */}
          {value.trim() === '' && searchHistory.length > 0 && (
            <div className="flex items-center justify-between px-3 py-2 border-b border-[#4B2E2B]/10">
              <div className="flex items-center gap-2 text-xs text-[#4B2E2B]/70">
                <History className="h-3 w-3" />
                Recent Searches
              </div>
              {onClearHistory && (
                <button
                  onClick={onClearHistory}
                  className="text-xs text-[#4B2E2B]/50 hover:text-[#4B2E2B]"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {/* Suggestions List */}
          {displayItems.length > 0 ? (
            <ul className="py-1">
              {displayItems.map((code, index) => (
                <li key={`${code}-${index}`}>
                  <button
                    onClick={() => handleSelect(code)}
                    className="w-full px-3 py-2 text-left hover:bg-[#4B2E2B]/10 transition-colors flex items-center gap-2 text-[#4B2E2B]"
                  >
                    {value.trim() === '' ? (
                      <History className="h-4 w-4 text-[#4B2E2B]/50" />
                    ) : (
                      <MapPin className="h-4 w-4 text-[#4B2E2B]/50" />
                    )}
                    <span className="font-medium">{code}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-3 py-4 text-center text-sm text-[#4B2E2B]/50">
              No Postleitzahlen found
            </div>
          )}

          {/* Suggestions count */}
          {value && filteredSuggestions.length > 0 && (
            <div className="px-3 py-2 border-t border-[#4B2E2B]/10 text-xs text-[#4B2E2B]/50 text-center">
              {filteredSuggestions.length} Postleitzahl{filteredSuggestions.length !== 1 ? 'en' : ''} available
            </div>
          )}
        </div>
      )}
    </div>
  );
};
