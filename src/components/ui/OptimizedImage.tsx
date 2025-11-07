import { useState, useEffect, useRef } from 'react';
import { logger } from '@/utils/logger';
import { getDirectusAssetUrl, buildSrcSet } from '@/lib/directus-blog';
import { cn } from '@/lib/utils';

export interface OptimizedImageProps {
  src: string | null | undefined;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  fallbackSrc?: string;
  loading?: 'lazy' | 'eager';
  quality?: number;
  format?: 'webp' | 'jpg' | 'png';
  sizes?: string;
  onLoad?: () => void;
  onError?: () => void;
  aspectRatio?: 'square' | 'portrait' | 'landscape' | number;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
}

/**
 * Optimized image component with Context7-based strategies:
 * - Lazy loading support
 * - Responsive srcset generation
 * - Error handling with fallback
 * - Loading placeholder
 * - Retry mechanism
 */
export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  className,
  fallbackSrc,
  loading = 'lazy',
  quality = 80,
  format,
  sizes,
  onLoad,
  onError,
  aspectRatio,
  objectFit = 'cover'
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  const maxRetries = 3;

  // Generate optimized image URL
  useEffect(() => {
    if (!src) {
      setImageSrc(null);
      setIsLoading(false);
      return;
    }

    try {
      // Check if it's already a full URL, blob URL, or data URL
      // These should be used directly without processing
      if (
        src.startsWith('http://') || 
        src.startsWith('https://') || 
        src.startsWith('blob:') || 
        src.startsWith('data:')
      ) {
        setImageSrc(src);
      } else {
        // Use Directus asset URL with optimizations for file IDs
        const params: Record<string, string | number> = {
          quality
        };

        if (width) params.width = width;
        if (format) params.format = format;

        const optimizedUrl = getDirectusAssetUrl(src, params);
        setImageSrc(optimizedUrl || src);
      }
    } catch (error) {
      logger.error('❌ Failed to generate image URL:', error);
      setImageSrc(src);
    }
  }, [src, width, quality, format]);

  // Generate responsive srcset
  const generateSrcSet = (): string | undefined => {
    if (!src || !width) return undefined;

    // Don't generate srcset for blob URLs, data URLs, or full HTTP(S) URLs
    // Only generate for Directus file IDs
    if (
      src.startsWith('blob:') || 
      src.startsWith('data:') || 
      src.startsWith('http://') || 
      src.startsWith('https://')
    ) {
      return undefined;
    }

    const widths = [width, width * 2, width * 3].filter(w => w <= 2400);
    return buildSrcSet(src, widths, { format: format || 'webp', quality });
  };

  // Handle image load
  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
    onLoad?.();
  };

  // Handle image error with retry
  const handleError = () => {
    logger.warn('⚠️ Image load error:', { src: imageSrc, retryCount });

    if (retryCount < maxRetries && imageSrc) {
      // Retry with exponential backoff
      const delay = Math.pow(2, retryCount) * 1000;
      setTimeout(() => {
        setRetryCount(prev => prev + 1);
        // Force reload by appending timestamp
        if (imgRef.current) {
          const separator = imageSrc.includes('?') ? '&' : '?';
          imgRef.current.src = `${imageSrc}${separator}_retry=${Date.now()}`;
        }
      }, delay);
    } else {
      setIsLoading(false);
      setHasError(true);
      onError?.();
    }
  };

  // Calculate aspect ratio style
  const getAspectRatioStyle = (): React.CSSProperties => {
    if (!aspectRatio) return {};

    if (typeof aspectRatio === 'number') {
      return { aspectRatio: aspectRatio.toString() };
    }

    const ratios: Record<string, number> = {
      square: 1,
      portrait: 3 / 4,
      landscape: 4 / 3
    };

    return { aspectRatio: ratios[aspectRatio]?.toString() || '1' };
  };

  // Use fallback if error occurred
  const displaySrc = hasError && fallbackSrc ? fallbackSrc : imageSrc;

  if (!displaySrc) {
    return (
      <div
        className={cn(
          'bg-muted flex items-center justify-center',
          className
        )}
        style={{ width, height, ...getAspectRatioStyle() }}
      >
        <span className="text-muted-foreground text-sm">No image</span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden', className)} style={getAspectRatioStyle()}>
      {/* Loading skeleton */}
      {isLoading && (
        <div
          className="absolute inset-0 bg-muted animate-pulse"
          style={{ width, height }}
        />
      )}

      {/* Image */}
      <img
        ref={imgRef}
        src={displaySrc}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        srcSet={generateSrcSet()}
        sizes={sizes || (width ? `${width}px` : '100vw')}
        onLoad={handleLoad}
        onError={handleError}
        className={cn(
          'transition-opacity duration-300',
          isLoading ? 'opacity-0' : 'opacity-100',
          hasError && fallbackSrc ? 'opacity-50' : '',
          objectFit === 'cover' && 'object-cover',
          objectFit === 'contain' && 'object-contain',
          objectFit === 'fill' && 'object-fill',
          objectFit === 'none' && 'object-none',
          objectFit === 'scale-down' && 'object-scale-down'
        )}
        style={{
          width: width ? `${width}px` : '100%',
          height: height ? `${height}px` : '100%',
          objectFit
        }}
      />

      {/* Error overlay */}
      {hasError && !fallbackSrc && (
        <div className="absolute inset-0 bg-muted flex items-center justify-center">
          <div className="text-center p-4">
            <p className="text-muted-foreground text-sm">Failed to load image</p>
            {retryCount < maxRetries && (
              <button
                onClick={() => {
                  setRetryCount(0);
                  setHasError(false);
                  setIsLoading(true);
                  if (imgRef.current) {
                    imgRef.current.src = imageSrc || '';
                  }
                }}
                className="mt-2 text-xs text-primary hover:underline"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

