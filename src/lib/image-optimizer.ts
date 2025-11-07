import { logger } from '@/utils/logger';

/**
 * Image optimization configuration based on Context7 MCP strategies
 */
export interface ImageOptimizationOptions {
  maxWidth: number;
  maxHeight: number;
  quality: number; // 0-1 (0.8 = 80%)
  format?: 'jpeg' | 'webp' | 'png';
  maintainAspectRatio?: boolean;
}

export interface OptimizedImageResult {
  file: File;
  originalSize: number;
  optimizedSize: number;
  dimensions: { width: number; height: number };
  format: string;
}

/**
 * Check if WebP format is supported by the browser
 */
export const isWebPSupported = (): Promise<boolean> => {
  return new Promise((resolve) => {
    const webP = new Image();
    webP.onload = webP.onerror = () => {
      resolve(webP.height === 2);
    };
    webP.src = 'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA';
  });
};

/**
 * Resize image using Canvas API
 */
const resizeImage = (
  image: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
  maintainAspectRatio: boolean = true
): { width: number; height: number } => {
  let { width, height } = image;

  if (maintainAspectRatio) {
    if (width > height) {
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
    } else {
      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }
    }
  } else {
    width = Math.min(width, maxWidth);
    height = Math.min(height, maxHeight);
  }

  return { width: Math.round(width), height: Math.round(height) };
};

/**
 * Convert image to blob with specified format and quality
 */
const imageToBlob = (
  canvas: HTMLCanvasElement,
  format: string,
  quality: number
): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to convert image to blob'));
        }
      },
      `image/${format}`,
      quality
    );
  });
};

/**
 * Load image from file
 */
const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
};

/**
 * Optimize image based on Context7 MCP strategies
 * 
 * Strategy:
 * - Client-side resizing to reduce upload size
 * - Quality optimization (80-95% based on image type)
 * - Format optimization (WebP when supported)
 * - Maintain aspect ratio
 */
export const optimizeImage = async (
  file: File,
  options: Partial<ImageOptimizationOptions> = {}
): Promise<OptimizedImageResult> => {
  const startTime = performance.now();
  logger.debug('🖼️ Starting image optimization:', {
    fileName: file.name,
    originalSize: file.size,
    type: file.type
  });

  // Default options based on Context7 recommendations
  const defaultOptions: ImageOptimizationOptions = {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.85, // 85% quality
    maintainAspectRatio: true
  };

  const opts: ImageOptimizationOptions = { ...defaultOptions, ...options };

  try {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      throw new Error('File is not an image');
    }

    // Load image
    const image = await loadImage(file);
    logger.debug('✅ Image loaded:', {
      originalWidth: image.width,
      originalHeight: image.height
    });

    // Calculate new dimensions
    const dimensions = resizeImage(
      image,
      opts.maxWidth,
      opts.maxHeight,
      opts.maintainAspectRatio
    );

    logger.debug('📐 Calculated dimensions:', dimensions);

    // Create canvas and draw resized image
    const canvas = document.createElement('canvas');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }

    // Use high-quality image rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, dimensions.width, dimensions.height);

    // Determine output format
    let outputFormat = opts.format;
    if (!outputFormat) {
      // Check WebP support
      const webPSupported = await isWebPSupported();
      if (webPSupported && file.type !== 'image/png' && file.type !== 'image/gif') {
        outputFormat = 'webp';
        logger.debug('✅ WebP supported, using WebP format');
      } else {
        // Keep original format or default to JPEG
        if (file.type === 'image/png') {
          outputFormat = 'png';
        } else {
          outputFormat = 'jpeg';
        }
      }
    }

    // Convert to blob
    const blob = await imageToBlob(canvas, outputFormat, opts.quality);
    
    // Create new file with optimized data
    const optimizedFile = new File(
      [blob],
      file.name.replace(/\.[^/.]+$/, `.${outputFormat}`),
      {
        type: `image/${outputFormat}`,
        lastModified: Date.now()
      }
    );

    const optimizationTime = performance.now() - startTime;
    const sizeReduction = ((file.size - optimizedFile.size) / file.size) * 100;

    logger.debug('✅ Image optimization complete:', {
      originalSize: file.size,
      optimizedSize: optimizedFile.size,
      sizeReduction: `${sizeReduction.toFixed(1)}%`,
      dimensions,
      format: outputFormat,
      time: `${optimizationTime.toFixed(0)}ms`
    });

    return {
      file: optimizedFile,
      originalSize: file.size,
      optimizedSize: optimizedFile.size,
      dimensions,
      format: outputFormat
    };
  } catch (error) {
    logger.error('❌ Image optimization failed:', error);
    throw error;
  }
};

/**
 * Optimize image for profile photos (smaller dimensions)
 */
export const optimizeProfileImage = async (
  file: File
): Promise<OptimizedImageResult> => {
  return optimizeImage(file, {
    maxWidth: 800,
    maxHeight: 800,
    quality: 0.9, // Higher quality for profile photos
    maintainAspectRatio: true
  });
};

/**
 * Optimize image for portfolio (larger dimensions)
 */
export const optimizePortfolioImage = async (
  file: File
): Promise<OptimizedImageResult> => {
  return optimizeImage(file, {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.85, // Slightly lower quality for portfolio (can be larger files)
    maintainAspectRatio: true
  });
};

