import { logger } from '@/utils/logger';

import { Badge } from "@/components/ui/badge";
import { User, Scissors } from "lucide-react";

interface UserTypeBannerProps {
  userType: 'stylist' | 'client';
  className?: string;
}

export const UserTypeBanner = ({ userType, className = "" }: UserTypeBannerProps) => {
  const isStylist = userType === 'stylist';
  
  logger.debug('🏷️ UserTypeBanner rendering with userType:', userType);
  
  return (
    <div className={`absolute top-1 right-1 z-[1000] ${className}`}>
      <Badge 
        variant={isStylist ? "default" : "secondary"}
        className={`
          flex items-center gap-1.5 px-2 py-1 text-xs font-bold shadow-xl border-2 rounded-full
          ${isStylist 
            ? "bg-strandly-brown text-white border-white hover:bg-strandly-brown/90" 
            : "bg-warm-beige text-cocoa-brown border-strandly-brown hover:bg-warm-beige/90"
          }
        `}
        style={{
          minWidth: '60px',
          height: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {isStylist ? (
          <>
            <Scissors className="h-3 w-3" />
            <span>Stylist</span>
          </>
        ) : (
          <>
            <User className="h-3 w-3" />
            <span>Client</span>
          </>
        )}
      </Badge>
    </div>
  );
};
