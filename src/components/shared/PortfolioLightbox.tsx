import { useState, useEffect, useCallback, useRef } from "react";
import {
  Dialog,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  Maximize2,
  Minimize2,
  RotateCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PortfolioImage {
  url: string;
  alt?: string;
  caption?: string;
}

interface PortfolioLightboxProps {
  images: PortfolioImage[];
  initialIndex?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stylistName?: string;
}

export function PortfolioLightbox({
  images,
  initialIndex = 0,
  open,
  onOpenChange,
  stylistName,
}: PortfolioLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Touch gesture state
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null);

  const minSwipeDistance = 50;

  // Reset state when image changes or dialog opens
  useEffect(() => {
    setZoom(1);
    setRotation(0);
    setPosition({ x: 0, y: 0 });
  }, [currentIndex]);

  useEffect(() => {
    if (open) {
      setCurrentIndex(initialIndex);
      setZoom(1);
      setRotation(0);
      setPosition({ x: 0, y: 0 });
    }
  }, [open, initialIndex]);

  const goToNext = useCallback(() => {
    if (currentIndex < images.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [currentIndex, images.length]);

  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(prev + 0.5, 4));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const newZoom = Math.max(prev - 0.5, 1);
      if (newZoom === 1) {
        setPosition({ x: 0, y: 0 });
      }
      return newZoom;
    });
  }, []);

  const handleResetZoom = useCallback(() => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
    setRotation(0);
  }, []);

  const handleRotate = useCallback(() => {
    setRotation((prev) => (prev + 90) % 360);
  }, []);

  const handleDownload = useCallback(async () => {
    const image = images[currentIndex];
    if (!image?.url) return;

    try {
      const response = await fetch(image.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${stylistName || "portfolio"}-${currentIndex + 1}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch {
      // Fallback: open in new tab
      window.open(image.url, "_blank");
    }
  }, [currentIndex, images, stylistName]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;

    if (!isFullscreen) {
      containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  }, [isFullscreen]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          goToPrev();
          break;
        case "ArrowRight":
          e.preventDefault();
          goToNext();
          break;
        case "Escape":
          e.preventDefault();
          onOpenChange(false);
          break;
        case "+":
        case "=":
          e.preventDefault();
          handleZoomIn();
          break;
        case "-":
          e.preventDefault();
          handleZoomOut();
          break;
        case "0":
          e.preventDefault();
          handleResetZoom();
          break;
        case "r":
          e.preventDefault();
          handleRotate();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, goToNext, goToPrev, handleZoomIn, handleZoomOut, handleResetZoom, handleRotate, onOpenChange]);

  // Mouse drag for panning when zoomed
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (zoom > 1) {
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
      }
    },
    [zoom, position]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isDragging && zoom > 1) {
        setPosition({
          x: e.clientX - dragStart.x,
          y: e.clientY - dragStart.y,
        });
      }
    },
    [isDragging, dragStart, zoom]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Touch handlers for swipe navigation
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (zoom > 1) return; // Don't swipe when zoomed
      setTouchEnd(null);
      setTouchStart({
        x: e.targetTouches[0].clientX,
        y: e.targetTouches[0].clientY,
      });
    },
    [zoom]
  );

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    setTouchEnd({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY,
    });
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart || !touchEnd) return;

    const distanceX = touchStart.x - touchEnd.x;
    const isHorizontalSwipe = Math.abs(distanceX) > minSwipeDistance;

    if (isHorizontalSwipe) {
      if (distanceX > 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }
  }, [touchStart, touchEnd, goToNext, goToPrev]);

  // Double-click to zoom
  const handleDoubleClick = useCallback(() => {
    if (zoom === 1) {
      setZoom(2);
    } else {
      setZoom(1);
      setPosition({ x: 0, y: 0 });
    }
  }, [zoom]);

  // Scroll to zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      if (e.deltaY < 0) {
        setZoom((prev) => Math.min(prev + 0.2, 4));
      } else {
        setZoom((prev) => {
          const newZoom = Math.max(prev - 0.2, 1);
          if (newZoom === 1) setPosition({ x: 0, y: 0 });
          return newZoom;
        });
      }
    },
    []
  );

  if (!images || images.length === 0) return null;

  const currentImage = images[currentIndex];
  const hasMultiple = images.length > 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="bg-black/95 backdrop-blur-sm" />
        <DialogPrimitive.Content
          ref={containerRef}
          className="fixed inset-0 z-50 flex flex-col outline-none"
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          {/* Accessible but hidden title */}
          <DialogTitle className="sr-only">
            {stylistName ? `${stylistName}'s Portfolio` : "Portfolio"} - Image{" "}
            {currentIndex + 1} of {images.length}
          </DialogTitle>

          {/* Top toolbar */}
          <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 pb-12 pt-[max(0.75rem,env(safe-area-inset-top))] bg-gradient-to-b from-black/90 via-black/50 to-transparent">
            {/* Image counter */}
            <div className="flex items-center gap-3">
              <span className="text-white text-sm font-bold bg-black/60 px-4 py-2 rounded-full backdrop-blur-md border border-white/10 tabular-nums">
                {currentIndex + 1} / {images.length}
              </span>
              {currentImage?.caption && (
                <span className="text-white/80 text-sm hidden md:inline truncate max-w-[400px] font-medium drop-shadow-sm">
                  {currentImage.caption}
                </span>
              )}
            </div>

            {/* Toolbar actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Zoom controls - hidden on very small screens to save space, but visible on most */}
              <div className="flex items-center bg-white/10 rounded-xl p-0.5 backdrop-blur-md border border-white/10">
                <button
                  onClick={handleZoomOut}
                  disabled={zoom <= 1}
                  className="p-2 sm:p-2.5 text-white/80 hover:text-white hover:bg-white/10 active:bg-white/20 rounded-lg transition-all disabled:opacity-30"
                  title="Zoom out (−)"
                >
                  <ZoomOut className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
                <span className="text-white/80 text-[10px] sm:text-xs min-w-[2.5rem] sm:min-w-[3rem] text-center tabular-nums font-bold">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  disabled={zoom >= 4}
                  className="p-2 sm:p-2.5 text-white/80 hover:text-white hover:bg-white/10 active:bg-white/20 rounded-lg transition-all disabled:opacity-30"
                  title="Zoom in (+)"
                >
                  <ZoomIn className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>

              <div className="w-px h-6 bg-white/20 mx-1 hidden sm:block" />

              {/* Rotate */}
              <button
                onClick={handleRotate}
                className="p-2.5 text-white/80 hover:text-white hover:bg-white/10 active:bg-white/20 rounded-xl bg-white/5 backdrop-blur-md border border-white/5 transition-all"
                title="Rotate (R)"
              >
                <RotateCw className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              {/* Download */}
              <button
                onClick={handleDownload}
                className="p-2.5 text-white/80 hover:text-white hover:bg-white/10 active:bg-white/20 rounded-xl bg-white/5 backdrop-blur-md border border-white/5 transition-all"
                title="Download"
              >
                <Download className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              {/* Fullscreen */}
              <button
                onClick={toggleFullscreen}
                className="p-2.5 text-white/80 hover:text-white hover:bg-white/10 active:bg-white/20 rounded-xl bg-white/5 backdrop-blur-md border border-white/5 transition-all hidden sm:flex"
                title="Fullscreen"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-5 h-5 sm:w-6 sm:h-6" />
                ) : (
                  <Maximize2 className="w-5 h-5 sm:w-6 sm:h-6" />
                )}
              </button>

              <div className="w-px h-6 bg-white/20 mx-1" />

              {/* Close */}
              <button
                onClick={() => onOpenChange(false)}
                className="p-2.5 text-white hover:text-white bg-strandly-brown/80 active:bg-strandly-brown hover:bg-strandly-brown rounded-xl backdrop-blur-md transition-all shadow-lg"
                title="Close (Esc)"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Main image area */}
          <div
            className={cn(
              "flex-1 flex items-center justify-center relative overflow-hidden select-none",
              zoom > 1 ? "cursor-grab" : "cursor-default",
              isDragging && "cursor-grabbing"
            )}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onDoubleClick={handleDoubleClick}
            onWheel={handleWheel}
          >
            {/* Previous button */}
            {hasMultiple && currentIndex > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToPrev();
                }}
                className="absolute left-2 sm:left-4 z-10 p-2 sm:p-3 rounded-full bg-black/50 text-white/90 hover:bg-black/70 hover:text-white transition-all hover:scale-110 backdrop-blur-sm"
                title="Previous image (←)"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            )}

            {/* Image */}
            <img
              ref={imageRef}
              src={currentImage?.url}
              alt={
                currentImage?.alt ||
                `${stylistName || "Portfolio"} image ${currentIndex + 1}`
              }
              className="max-h-[calc(100vh-120px)] max-w-[calc(100vw-80px)] sm:max-w-[calc(100vw-160px)] object-contain transition-transform duration-200 ease-out"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                userSelect: "none",
              }}
              draggable={false}
            />

            {/* Next button */}
            {hasMultiple && currentIndex < images.length - 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToNext();
                }}
                className="absolute right-2 sm:right-4 z-10 p-2 sm:p-3 rounded-full bg-black/50 text-white/90 hover:bg-black/70 hover:text-white transition-all hover:scale-110 backdrop-blur-sm"
                title="Next image (→)"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            )}
          </div>

          {/* Bottom thumbnail strip */}
          {hasMultiple && (
            <div className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/70 to-transparent px-4 py-3">
              <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index)}
                    className={cn(
                      "flex-shrink-0 w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 transition-all duration-200",
                      index === currentIndex
                        ? "border-white ring-1 ring-white/50 scale-110"
                        : "border-transparent opacity-60 hover:opacity-100 hover:border-white/40"
                    )}
                  >
                    <img
                      src={image.url}
                      alt={`Thumbnail ${index + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
