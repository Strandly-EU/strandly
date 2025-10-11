import { cn } from "@/lib/utils";
// import { Loader2 } from "lucide-react"; // Unused import
import { Button } from "./button";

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
    <div className={cn("flex flex-col items-center space-y-4", className)}>
      {/* Enhanced spinner with gradient and pulse effect */}
      <div className="relative">
        <div className={cn(
          "rounded-full border-4 border-cocoa-brown/20",
          sizeClasses[size]
        )}>
          <div className={cn(
            "rounded-full border-4 border-cocoa-brown border-t-transparent animate-spin",
            sizeClasses[size]
          )} />
        </div>
        {/* Inner pulse effect */}
        <div className={cn(
          "absolute inset-0 rounded-full bg-cocoa-brown/10 animate-ping",
          sizeClasses[size]
        )} />
      </div>
      {text && (
        <div className="text-center">
          <p className="font-body text-foreground text-sm font-medium animate-pulse">
            {text}
          </p>
          {/* Loading dots animation */}
          <div className="flex justify-center space-x-1 mt-2">
            <div className="w-1 h-1 bg-cocoa-brown rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-1 h-1 bg-cocoa-brown rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-1 h-1 bg-cocoa-brown rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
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
        <div key={i} className="group">
          <div className="animate-pulse">
            {/* Card container with proper styling */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
              {/* Image skeleton */}
              <div className="h-48 w-full bg-gradient-to-br from-muted/30 to-muted/60 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer" />
              </div>
              
              {/* Content skeleton */}
              <div className="p-4 space-y-3">
                {/* Name and rating */}
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="h-5 bg-muted/50 rounded w-3/4" />
                    <div className="h-4 bg-muted/40 rounded w-1/2" />
                  </div>
                  <div className="h-4 bg-muted/50 rounded w-12 ml-2" />
                </div>
                
                {/* Location */}
                <div className="flex items-center space-x-2">
                  <div className="h-3 w-3 bg-muted/40 rounded-full" />
                  <div className="h-3 bg-muted/40 rounded w-2/3" />
                </div>
                
                {/* Experience and price */}
                <div className="flex items-center justify-between">
                  <div className="h-3 bg-muted/40 rounded w-1/3" />
                  <div className="h-3 bg-muted/40 rounded w-1/4" />
                </div>
                
                {/* Services tags */}
                <div className="flex space-x-1">
                  <div className="h-6 bg-muted/40 rounded-full w-16" />
                  <div className="h-6 bg-muted/40 rounded-full w-20" />
                  <div className="h-6 bg-muted/40 rounded-full w-14" />
                </div>
                
                {/* Bio */}
                <div className="space-y-1">
                  <div className="h-3 bg-muted/40 rounded w-full" />
                  <div className="h-3 bg-muted/40 rounded w-4/5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const ErrorState = ({ 
  title = "Something went wrong",
  message = "We encountered an error while loading the data.",
  onRetry,
  className 
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) => {
  return (
    <div className={cn("text-center py-16", className)}>
      <div className="text-6xl mb-4">😔</div>
      <h3 className="text-xl font-display text-foreground mb-2">{title}</h3>
      <p className="font-body text-muted-foreground mb-6 max-w-md mx-auto">
        {message}
      </p>
      {onRetry && (
        <Button 
          variant="outline" 
          onClick={onRetry}
          className="font-body"
        >
          Try Again
        </Button>
      )}
    </div>
  );
};
