import React, { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ImageIcon, X, ChevronLeft, ChevronRight, Download, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PortfolioGalleryProps {
  images: string[]
  stylistName?: string
  className?: string
}

export const PortfolioGallery: React.FC<PortfolioGalleryProps> = ({ 
  images, 
  stylistName = 'Stylist',
  className 
}) => {
  const [selectedImage, setSelectedImage] = useState<number | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const openLightbox = (index: number) => {
    setSelectedImage(index)
    setIsFullscreen(true)
    document.body.style.overflow = 'hidden'
  }

  const closeLightbox = () => {
    setSelectedImage(null)
    setIsFullscreen(false)
    document.body.style.overflow = 'unset'
  }

  const nextImage = () => {
    if (selectedImage !== null) {
      setSelectedImage((selectedImage + 1) % images.length)
    }
  }

  const prevImage = () => {
    if (selectedImage !== null) {
      setSelectedImage(selectedImage === 0 ? images.length - 1 : selectedImage - 1)
    }
  }

  const downloadImage = (imageUrl: string, index: number) => {
    const link = document.createElement('a')
    link.href = imageUrl
    link.download = `${stylistName}-portfolio-${index + 1}.jpg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (images.length === 0) {
    return (
      <div className={cn("bg-card rounded-2xl border border-border/30 p-8", className)}>
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-cocoa-brown/10 flex items-center justify-center mx-auto mb-4">
            <ImageIcon className="h-8 w-8 text-cocoa-brown" />
          </div>
          <h3 className="font-display text-xl text-foreground mb-2">Portfolio Coming Soon</h3>
          <p className="font-body text-muted-foreground mb-6">
            This stylist is working on adding their portfolio images. Check back later to see their amazing work!
          </p>
          
          {/* Sample portfolio placeholders */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 max-w-4xl mx-auto">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-square bg-gradient-to-br from-warm-white to-warm-beige rounded-xl border border-dashed border-border/50 flex items-center justify-center">
                <div className="text-center">
                  <ImageIcon className="h-6 w-6 text-cocoa-brown/50 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">Sample {i + 1}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={cn("bg-card rounded-2xl border border-border/30 p-6", className)}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-2xl text-foreground mb-1">Portfolio Gallery</h3>
            <p className="font-body text-muted-foreground">
              {images.length} {images.length === 1 ? 'image' : 'images'} showcasing {stylistName}'s work
            </p>
          </div>
          <Badge variant="secondary" className="font-body">
            {images.length} {images.length === 1 ? 'Image' : 'Images'}
          </Badge>
        </div>

        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 [column-fill:_balance]">
          {images.map((src, i) => (
            <div key={i} className="mb-4 break-inside-avoid group">
              <div className="relative rounded-xl overflow-hidden border border-border/30 shadow-soft hover:shadow-lg transition-all duration-300 group-hover:scale-[1.02]">
                <img 
                  src={src} 
                  alt={`${stylistName} Portfolio ${i + 1}`} 
                  className="w-full h-auto object-cover cursor-pointer" 
                  loading="lazy"
                  onClick={() => openLightbox(i)}
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="bg-white/90 hover:bg-white text-foreground"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {isFullscreen && selectedImage !== null && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <div className="relative max-w-7xl max-h-full">
            {/* Close button */}
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white"
              onClick={closeLightbox}
            >
              <X className="h-5 w-5" />
            </Button>

            {/* Navigation buttons */}
            {images.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white"
                  onClick={prevImage}
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white"
                  onClick={nextImage}
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </>
            )}

            {/* Image */}
            <img
              src={images[selectedImage]}
              alt={`${stylistName} Portfolio ${selectedImage + 1}`}
              className="max-w-full max-h-[90vh] object-contain"
            />

            {/* Image info and actions */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/50 rounded-lg px-4 py-2">
              <span className="text-white text-sm font-body">
                {selectedImage + 1} of {images.length}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/20"
                onClick={() => downloadImage(images[selectedImage], selectedImage)}
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default PortfolioGallery
