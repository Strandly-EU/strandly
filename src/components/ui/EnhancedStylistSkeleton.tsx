import React from 'react';
import { cn } from '@/lib/utils';

interface EnhancedStylistSkeletonProps {
  count?: number;
  columns?: number;
  className?: string;
  showHeader?: boolean;
}

export const EnhancedStylistSkeleton: React.FC<EnhancedStylistSkeletonProps> = ({
  count = 8,
  columns = 4,
  className,
  showHeader = true
}) => {
  const gridCols = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2", 
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
  };

  const StylistCardSkeleton = () => (
    <div className="group relative bg-card rounded-3xl border border-border/30 shadow-soft overflow-hidden animate-pulse">
      {/* Image skeleton with shimmer effect */}
      <div className="relative h-64 w-full bg-gradient-to-br from-muted/30 to-muted/60 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer" />
        
        {/* Top right corner elements */}
        <div className="absolute top-3 right-3 flex gap-2">
          <div className="w-8 h-8 bg-white/80 rounded-full" />
          <div className="w-8 h-8 bg-white/80 rounded-full" />
        </div>
        
        {/* Business badge */}
        <div className="absolute top-3 left-3">
          <div className="w-16 h-6 bg-white/90 rounded-full" />
        </div>
      </div>
      
      {/* Content skeleton */}
      <div className="p-4 space-y-3">
        {/* Name and rating */}
        <div className="flex items-start justify-between">
          <div className="space-y-2 flex-1">
            <div className="h-5 bg-muted/50 rounded w-3/4" />
            <div className="h-4 bg-muted/40 rounded w-1/2" />
          </div>
          <div className="flex items-center gap-1 ml-2">
            <div className="w-4 h-4 bg-muted/50 rounded" />
            <div className="h-4 bg-muted/50 rounded w-8" />
          </div>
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
        
        {/* Book button */}
        <div className="pt-2">
          <div className="h-9 bg-muted/50 rounded-lg w-full" />
        </div>
      </div>
    </div>
  );

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header skeleton */}
      {showHeader && (
        <div className="flex items-center justify-between animate-pulse">
          <div className="flex items-center space-x-2">
            <div className="h-4 w-4 bg-muted/50 rounded-full" />
            <div className="h-4 bg-muted/50 rounded w-32" />
          </div>
          <div className="h-8 bg-muted/50 rounded w-40" />
        </div>
      )}

      {/* Grid skeleton */}
      <div className={cn("grid gap-6", gridCols[columns as keyof typeof gridCols])}>
        {Array.from({ length: count }).map((_, i) => (
          <StylistCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
};

// Individual card skeleton for use in other components
export const StylistCardSkeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn(
    "group relative bg-card rounded-3xl border border-border/30 shadow-soft overflow-hidden animate-pulse min-w-[280px] max-w-[400px] w-full",
    className
  )}>
    {/* Image skeleton with shimmer effect */}
    <div className="relative h-64 w-full bg-gradient-to-br from-muted/30 to-muted/60 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer" />
      
      {/* Top right corner elements */}
      <div className="absolute top-3 right-3 flex gap-2">
        <div className="w-8 h-8 bg-white/80 rounded-full" />
        <div className="w-8 h-8 bg-white/80 rounded-full" />
      </div>
      
      {/* Business badge */}
      <div className="absolute top-3 left-3">
        <div className="w-16 h-6 bg-white/90 rounded-full" />
      </div>
    </div>
    
    {/* Content skeleton */}
    <div className="p-4 space-y-3">
      {/* Name and rating */}
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <div className="h-5 bg-muted/50 rounded w-3/4" />
          <div className="h-4 bg-muted/40 rounded w-1/2" />
        </div>
        <div className="flex items-center gap-1 ml-2">
          <div className="w-4 h-4 bg-muted/50 rounded" />
          <div className="h-4 bg-muted/50 rounded w-8" />
        </div>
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
      
      {/* Book button */}
      <div className="pt-2">
        <div className="h-9 bg-muted/50 rounded-lg w-full" />
      </div>
    </div>
  </div>
);

export default EnhancedStylistSkeleton;
