import { Badge } from "@/components/ui/badge";
import { User, Scissors } from "lucide-react";

interface UserTypeBannerProps {
  userType: 'stylist' | 'client';
  className?: string;
}

export const UserTypeBanner = ({ userType, className = "" }: UserTypeBannerProps) => {
  const isStylist = userType === 'stylist';
  
  return (
    <div className={`fixed top-4 right-4 z-[999] ${className}`}>
      <Badge 
        variant={isStylist ? "default" : "secondary"}
        className={`
          flex items-center gap-2 px-4 py-2 text-sm font-medium shadow-lg
          ${isStylist 
            ? "bg-[#6B3F1D] text-white border-[#6B3F1D]" 
            : "bg-[#e7cfb1] text-[#1a0f0a] border-[#6B3F1D]/30"
          }
        `}
      >
        {isStylist ? (
          <>
            <Scissors className="h-4 w-4" />
            Stylist
          </>
        ) : (
          <>
            <User className="h-4 w-4" />
            Client
          </>
        )}
      </Badge>
    </div>
  );
};
