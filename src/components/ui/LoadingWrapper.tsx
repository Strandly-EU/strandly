import React, { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface LoadingWrapperProps {
  isLoading: boolean;
  children: ReactNode;
  fallback?: ReactNode;
  className?: string;
  minHeight?: string;
}

export const LoadingWrapper: React.FC<LoadingWrapperProps> = ({
  isLoading,
  children,
  fallback,
  className,
  minHeight = "min-h-[200px]"
}) => {
  if (isLoading) {
    return (
      <div className={cn("flex items-center justify-center", minHeight, className)}>
        {fallback || (
          <div className="flex flex-col items-center space-y-4">
            <div className="w-8 h-8 border-4 border-cocoa-brown/20 border-t-cocoa-brown rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground font-body">Loading...</p>
          </div>
        )}
      </div>
    );
  }

  return <>{children}</>;
};
