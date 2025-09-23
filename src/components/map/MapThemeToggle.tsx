import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { mapThemes, MapTheme } from '@/lib/mapThemes';

interface MapThemeToggleProps {
  currentTheme: MapTheme;
  onThemeChange: (theme: MapTheme) => void;
}

export const MapThemeToggle: React.FC<MapThemeToggleProps> = ({
  currentTheme,
  onThemeChange
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="absolute top-4 left-4 z-10">
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            size="sm"
            className="bg-[#F5E6D3]/85 backdrop-blur-[20px] border-[#C9A66B]/30 shadow-[0_8px_32px_rgba(75,46,43,0.1),inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#E8D5B7]/90 hover:backdrop-blur-[25px] hover:shadow-[0_12px_40px_rgba(75,46,43,0.15),inset_0_1px_0_rgba(255,255,255,0.3)] hover:-translate-y-0.5 text-[#4B2E2B] font-medium rounded-2xl transition-all duration-300 ease-out"
          >
            <span className="mr-2 text-lg">{currentTheme.icon}</span>
            {currentTheme.name}
            <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56 bg-[#F5E6D3]/85 backdrop-blur-[20px] border-[#C9A66B]/30 shadow-[0_12px_40px_rgba(75,46,43,0.15),inset_0_1px_0_rgba(255,255,255,0.2)] rounded-2xl overflow-hidden">
          {mapThemes.map((theme) => (
            <DropdownMenuItem
              key={theme.id}
              onClick={() => {
                onThemeChange(theme);
                setIsOpen(false);
              }}
              className="flex items-center space-x-3 cursor-pointer hover:bg-[#E8D5B7]/90 hover:backdrop-blur-[15px] hover:translate-x-1 text-[#4B2E2B] focus:bg-[#E8D5B7]/90 rounded-xl mx-2 my-1 transition-all duration-200 ease-out"
            >
              <span className="text-lg">{theme.icon}</span>
              <span className="font-medium">{theme.name}</span>
              {currentTheme.id === theme.id && (
                <span className="ml-auto text-[#C9A66B] font-bold">✓</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
