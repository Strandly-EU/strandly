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
    <div className="group relative bg-background rounded-3xl border border-strandly-brown/30 shadow-warm overflow-hidden animate-pulse">
      {/* Image skeleton with shimmer effect */}
      <div className="relative h-64 w-full bg-gradient-to-br from-warm-white to-warm-beige overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer" />
        
        {/* Stylist Photo Placeholder - matches the actual card */}
        <div className="w-full h-full flex items-center justify-center">
          <div className="text-center text-muted-foreground">
            <div className="w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-2">
              <div className="w-8 h-8 bg-cocoa-brown/20 rounded-full" />
            </div>
            <div className="h-3 bg-cocoa-brown/20 rounded w-20 mx-auto" />
          </div>
        </div>
        
        {/* Business badge - top left */}
        <div className="absolute top-3 left-3">
          <div className="h-6 bg-strandly-brown/80 rounded-full w-16" />
        </div>
        
        {/* Favorite button - top right */}
        <div className="absolute top-3 right-3">
          <div className="w-8 h-8 bg-white/90 rounded-full" />
        </div>
      </div>
      
      {/* Content skeleton - simplified to match actual card */}
      <div className="p-4 space-y-3">
        {/* Name and headline */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            {/* Name */}
            <div className="h-6 bg-cocoa-brown/30 rounded w-3/4 mb-1" />
            {/* Headline */}
            <div className="h-4 bg-cocoa-brown/20 rounded w-1/2 mb-2" />
            {/* Bio preview */}
            <div className="space-y-1">
              <div className="h-3 bg-cocoa-brown/15 rounded w-full" />
              <div className="h-3 bg-cocoa-brown/15 rounded w-4/5" />
            </div>
          </div>
        </div>
        
        {/* Key Stats - Experience, Clients, Verified */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Experience */}
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-cocoa-brown/20 rounded" />
              <div className="h-3 bg-cocoa-brown/20 rounded w-16" />
            </div>
            {/* Clients */}
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-cocoa-brown/20 rounded" />
              <div className="h-3 bg-cocoa-brown/20 rounded w-12" />
            </div>
          </div>
          {/* Verified badge */}
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-500/30 rounded-full" />
            <div className="h-3 bg-green-500/30 rounded w-12" />
          </div>
        </div>
        
        {/* Price Range */}
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-cocoa-brown/20 rounded" />
          <div className="h-3 bg-cocoa-brown/20 rounded w-20" />
        </div>
        
        {/* Services/Specialties Tags */}
        <div className="flex flex-wrap gap-2">
          <div className="h-6 bg-strandly-brown/15 rounded-full w-16 border border-strandly-brown/40" />
          <div className="h-6 bg-strandly-brown/15 rounded-full w-20 border border-strandly-brown/40" />
          <div className="h-6 bg-strandly-brown/15 rounded-full w-14 border border-strandly-brown/40" />
          <div className="h-6 bg-warm-beige/50 rounded-full w-12 border border-cocoa-brown/30" />
        </div>
        
        {/* Book Now Button */}
        <div className="pt-3">
          <div className="h-9 bg-strandly-brown/20 rounded-lg w-full flex items-center justify-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-strandly-brown/40 rounded" />
              <div className="h-4 bg-strandly-brown/40 rounded w-16" />
            </div>
          </div>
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
    "group relative bg-background rounded-3xl border border-strandly-brown/30 shadow-warm overflow-hidden animate-pulse min-w-[280px] max-w-[400px] w-full",
    className
  )}>
    {/* Image skeleton with shimmer effect */}
    <div className="relative h-64 w-full bg-gradient-to-br from-warm-white to-warm-beige overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer" />
      
      {/* Stylist Photo Placeholder - matches the actual card */}
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <div className="w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mx-auto mb-2">
            <div className="w-8 h-8 bg-cocoa-brown/20 rounded-full" />
          </div>
          <div className="h-3 bg-cocoa-brown/20 rounded w-20 mx-auto" />
        </div>
      </div>
      
      {/* Business badge - top left */}
      <div className="absolute top-3 left-3">
        <div className="h-6 bg-strandly-brown/80 rounded-full w-16" />
      </div>
      
      {/* Favorite button - top right */}
      <div className="absolute top-3 right-3">
        <div className="w-8 h-8 bg-white/90 rounded-full" />
      </div>
    </div>
    
    {/* Content skeleton - simplified to match actual card */}
    <div className="p-4 space-y-3">
      {/* Name and headline */}
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          {/* Name */}
          <div className="h-6 bg-cocoa-brown/30 rounded w-3/4 mb-1" />
          {/* Headline */}
          <div className="h-4 bg-cocoa-brown/20 rounded w-1/2 mb-2" />
          {/* Bio preview */}
          <div className="space-y-1">
            <div className="h-3 bg-cocoa-brown/15 rounded w-full" />
            <div className="h-3 bg-cocoa-brown/15 rounded w-4/5" />
          </div>
        </div>
      </div>
      
      {/* Key Stats - Experience, Clients, Verified */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Experience */}
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-cocoa-brown/20 rounded" />
            <div className="h-3 bg-cocoa-brown/20 rounded w-16" />
          </div>
          {/* Clients */}
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-cocoa-brown/20 rounded" />
            <div className="h-3 bg-cocoa-brown/20 rounded w-12" />
          </div>
        </div>
        {/* Verified badge */}
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-green-500/30 rounded-full" />
          <div className="h-3 bg-green-500/30 rounded w-12" />
        </div>
      </div>
      
      {/* Price Range */}
      <div className="flex items-center gap-1">
        <div className="w-3 h-3 bg-cocoa-brown/20 rounded" />
        <div className="h-3 bg-cocoa-brown/20 rounded w-20" />
      </div>
      
      {/* Services/Specialties Tags */}
      <div className="flex flex-wrap gap-2">
        <div className="h-6 bg-strandly-brown/15 rounded-full w-16 border border-strandly-brown/40" />
        <div className="h-6 bg-strandly-brown/15 rounded-full w-20 border border-strandly-brown/40" />
        <div className="h-6 bg-strandly-brown/15 rounded-full w-14 border border-strandly-brown/40" />
        <div className="h-6 bg-warm-beige/50 rounded-full w-12 border border-cocoa-brown/30" />
      </div>
      
      {/* Book Now Button */}
      <div className="pt-3">
        <div className="h-9 bg-strandly-brown/20 rounded-lg w-full flex items-center justify-center">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-strandly-brown/40 rounded" />
            <div className="h-4 bg-strandly-brown/40 rounded w-16" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default EnhancedStylistSkeleton;
