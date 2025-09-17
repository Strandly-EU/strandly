import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg" | "xl";
  text?: string;
  className?: string;
  centered?: boolean;
}

const sizeClasses = {
  sm: "h-4 w-4",
  md: "h-6 w-6", 
  lg: "h-8 w-8",
  xl: "h-12 w-12"
};

export const LoadingSpinner = ({ 
  size = "md", 
  text = "Loading...", 
  className,
  centered = true 
}: LoadingSpinnerProps) => {
  const content = (
    <div className={cn("flex flex-col items-center space-y-3", className)}>
      <Loader2 className={cn("animate-spin text-cocoa-brown", sizeClasses[size])} />
      {text && (
        <p className="font-body text-muted-foreground text-sm animate-pulse">
          {text}
        </p>
      )}
    </div>
  );

  if (centered) {
    return (
      <div className="flex items-center justify-center min-h-[200px] w-full">
        {content}
      </div>
    );
  }

  return content;
};

export const LoadingGrid = ({ 
  count = 6, 
  columns = 3,
  className 
}: { 
  count?: number; 
  columns?: number;
  className?: string;
}) => {
  const gridCols = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2", 
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
  };

  return (
    <div className={cn("grid gap-6", gridCols[columns as keyof typeof gridCols], className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="animate-pulse">
            <div className="h-48 w-full rounded-3xl bg-muted/50" />
            <div className="space-y-2 mt-4">
              <div className="h-4 bg-muted/50 rounded w-3/4" />
              <div className="h-3 bg-muted/50 rounded w-1/2" />
              <div className="h-3 bg-muted/50 rounded w-2/3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
