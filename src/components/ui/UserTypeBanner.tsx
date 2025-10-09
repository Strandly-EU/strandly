import { Badge } from "@/components/ui/badge";
import { User, Scissors } from "lucide-react";

interface UserTypeBannerProps {
  userType: 'stylist' | 'client';
  className?: string;
}

export const UserTypeBanner = ({ userType, className = "" }: UserTypeBannerProps) => {
  const isStylist = userType === 'stylist';
  
  console.log('🏷️ UserTypeBanner rendering with userType:', userType);
  
  return (
    <div className={`absolute top-1 right-1 z-[1000] ${className}`}>
      <Badge 
        variant={isStylist ? "default" : "secondary"}
        className={`
          flex items-center gap-1.5 px-2 py-1 text-xs font-bold shadow-xl border-2 rounded-full
          ${isStylist 
            ? "bg-[#6B3F1D] text-white border-white hover:bg-[#6B3F1D]/90" 
            : "bg-[#e7cfb1] text-[#1a0f0a] border-[#6B3F1D] hover:bg-[#e7cfb1]/90"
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
