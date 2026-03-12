import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Image as ImageIcon, ZoomIn, Grid3x3, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { PortfolioLightbox } from "./PortfolioLightbox";

interface PortfolioImage {
  url: string;
  alt?: string;
  caption?: string;
}

interface PortfolioGalleryProps {
  images: PortfolioImage[];
  stylistName?: string;
}

type GridLayout = "grid" | "masonry";

export function PortfolioGallery({ images, stylistName }: PortfolioGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [layout, setLayout] = useState<GridLayout>("grid");

  const handleImageClick = (index: number) => {
    setSelectedIndex(index);
    setLightboxOpen(true);
  };

  if (!images || images.length === 0) {
    return (
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-12 text-center">
          <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-display text-lg text-muted-foreground mb-2">
            No Portfolio Images Yet
          </h3>
          <p className="text-muted-foreground text-sm">
            This stylist hasn't uploaded any portfolio images yet. Check back later!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Gallery header with controls */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {images.length} image{images.length !== 1 ? "s" : ""} showcasing{" "}
          {stylistName ? `${stylistName}'s` : "their"} work
        </p>
        {/* Layout toggle - visible on desktop */}
        <div className="hidden sm:flex items-center gap-1 bg-strandly-brown/10 rounded-lg p-1">
          <button
            onClick={() => setLayout("grid")}
            className={cn(
              "p-1.5 rounded-md transition-colors",
              layout === "grid"
                ? "bg-strandly-brown text-white"
                : "text-muted-foreground hover:text-foreground"
            )}
            title="Grid view"
          >
            <Grid3x3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setLayout("masonry")}
            className={cn(
              "p-1.5 rounded-md transition-colors",
              layout === "masonry"
                ? "bg-strandly-brown text-white"
                : "text-muted-foreground hover:text-foreground"
            )}
            title="Masonry view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid layout */}
      {layout === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {images.map((image, index) => (
            <PortfolioImageCard
              key={index}
              image={image}
              index={index}
              onClick={() => handleImageClick(index)}
              variant="square"
            />
          ))}
        </div>
      ) : (
        /* Masonry layout */
        <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
          {images.map((image, index) => (
            <PortfolioImageCard
              key={index}
              image={image}
              index={index}
              onClick={() => handleImageClick(index)}
              variant="masonry"
            />
          ))}
        </div>
      )}

      {/* Lightbox */}
      <PortfolioLightbox
        images={images}
        initialIndex={selectedIndex}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        stylistName={stylistName}
      />
    </div>
  );
}

// Individual image card with hover effects
interface PortfolioImageCardProps {
  image: PortfolioImage;
  index: number;
  onClick: () => void;
  variant: "square" | "masonry";
}

function PortfolioImageCard({
  image,
  index,
  onClick,
  variant,
}: PortfolioImageCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show overlay when element is in view
        setIsInView(entry.intersectionRatio > 0.4);
      },
      {
        threshold: [0.0, 0.4, 0.8, 1.0],
        rootMargin: "0px 0px -10% 0px" // Trigger slightly sooner
      }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => observer.disconnect();
  }, []);

  if (hasError) {
    return (
      <div
        className={cn(
          "relative rounded-xl overflow-hidden bg-strandly-brown/10 flex items-center justify-center",
          variant === "square" ? "aspect-square" : "min-h-[200px]"
        )}
      >
        <div className="text-center p-4">
          <ImageIcon className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-xs text-muted-foreground">Image unavailable</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      className={cn(
        "group relative rounded-xl overflow-hidden cursor-pointer",
        "transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1",
        variant === "square" ? "aspect-square" : "break-inside-avoid"
      )}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={image.alt || `View portfolio image ${index + 1}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {/* Loading skeleton */}
      {!isLoaded && (
        <div
          className={cn(
            "absolute inset-0 bg-strandly-brown/10 animate-pulse",
            variant === "square" ? "" : "min-h-[200px]"
          )}
        />
      )}

      {/* Image */}
      <img
        src={image.url}
        alt={image.alt || `Portfolio image ${index + 1}`}
        className={cn(
          "w-full h-full object-cover transition-transform duration-500 group-hover:scale-110",
          variant === "square" ? "absolute inset-0" : "",
          isLoaded ? "opacity-100" : "opacity-0"
        )}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
      />

      {/* Hover overlay & Scroll-trigger overlay */}
      <div 
        className={cn(
          "absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent transition-opacity duration-300 flex items-end justify-between p-3 sm:p-4",
          isInView ? "opacity-100 sm:opacity-0 pointer-events-auto" : "opacity-0 pointer-events-none", // Mobile scroll logic
          "group-hover:opacity-100 group-hover:pointer-events-auto" // Desktop hover logic
        )}
      >
        {/* Caption or index */}
        <div className="flex-1 min-w-0">
          {image.caption && (
            <p className="text-white text-sm font-medium truncate">
              {image.caption}
            </p>
          )}
        </div>

        {/* View button */}
        <div className="flex-shrink-0 ml-2">
          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onClick();
            }}
            className={cn(
              "flex items-center gap-2 bg-white/30 hover:bg-white/40 active:scale-90 backdrop-blur-lg px-4 py-2 rounded-full transition-all duration-200 shadow-lg border border-white/20",
              isInView ? "scale-100 sm:scale-95" : "scale-95",
              "group-hover:scale-100"
            )}
          >
            <ZoomIn className="w-5 h-5 text-white shadow-sm" />
            <span className="text-white text-sm font-bold shadow-sm">View</span>
          </button>
        </div>
      </div>

      {/* Corner badge for first image */}
      {index === 0 && (
        <div className="absolute top-2 left-2 bg-strandly-brown/90 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
          Featured
        </div>
      )}
    </div>
  );
}
