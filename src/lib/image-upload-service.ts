import { logger } from '@/utils/logger';
import { robustDirectusApi } from './robust-directus-api';
import { optimizeProfileImage, optimizePortfolioImage, OptimizedImageResult } from './image-optimizer';

export interface ImageUploadResult {
  id: string;
  url: string;
  dimensions: { width: number; height: number };
  size: number;
  format: string;
}

export interface ImageUploadOptions {
  type: 'profile' | 'portfolio';
  retryAttempts?: number;
  retryDelay?: number;
}

/**
 * Centralized image upload service with Context7 optimization strategy
 * 
 * Flow:
 * 1. Optimize image client-side (resize, compress, format conversion)
 * 2. Upload optimized image to Directus
 * 3. Return standardized metadata
 */
export class ImageUploadService {
  private static readonly DEFAULT_RETRY_ATTEMPTS = 3;
  private static readonly DEFAULT_RETRY_DELAY = 1000; // 1 second

  /**
   * Upload a single image with optimization
   */
  static async uploadImage(
    file: File,
    options: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    const startTime = performance.now();
    logger.debug('📤 Starting image upload:', {
      fileName: file.name,
      fileSize: file.size,
      type: options.type
    });

    try {
      // Step 1: Optimize image based on type
      let optimizedResult: OptimizedImageResult;
      
      if (options.type === 'profile') {
        optimizedResult = await optimizeProfileImage(file);
      } else {
        optimizedResult = await optimizePortfolioImage(file);
      }

      logger.debug('✅ Image optimized:', {
        originalSize: optimizedResult.originalSize,
        optimizedSize: optimizedResult.optimizedSize,
        reduction: `${((optimizedResult.originalSize - optimizedResult.optimizedSize) / optimizedResult.originalSize * 100).toFixed(1)}%`
      });

      // Step 2: Upload to Directus with retry logic
      const uploadResult = await this.uploadWithRetry(
        optimizedResult.file,
        options.type === 'profile' ? 'profile' : 'portfolio',
        options.retryAttempts || this.DEFAULT_RETRY_ATTEMPTS,
        options.retryDelay || this.DEFAULT_RETRY_DELAY
      );

      if (!uploadResult.image?.id) {
        throw new Error(uploadResult.error || 'Failed to upload image');
      }

      // Step 3: Construct image URL
      const directusUrl = import.meta.env.VITE_DIRECTUS_URL || '';
      const imageUrl = `${directusUrl}/assets/${uploadResult.image.id}`;

      const uploadTime = performance.now() - startTime;
      logger.debug('✅ Image upload complete:', {
        imageId: uploadResult.image.id,
        url: imageUrl,
        dimensions: optimizedResult.dimensions,
        totalTime: `${uploadTime.toFixed(0)}ms`
      });

      return {
        id: uploadResult.image.id,
        url: imageUrl,
        dimensions: optimizedResult.dimensions,
        size: optimizedResult.optimizedSize,
        format: optimizedResult.format
      };
    } catch (error) {
      logger.error('❌ Image upload failed:', error);
      throw error;
    }
  }

  /**
   * Upload multiple images (for portfolio)
   */
  static async uploadImages(
    files: File[],
    options: ImageUploadOptions
  ): Promise<ImageUploadResult[]> {
    logger.debug('📤 Starting batch image upload:', {
      count: files.length,
      type: options.type
    });

    const results = await Promise.allSettled(
      files.map(file => this.uploadImage(file, options))
    );

    const successful: ImageUploadResult[] = [];
    const failed: { file: string; error: string }[] = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successful.push(result.value);
      } else {
        failed.push({
          file: files[index].name,
          error: result.reason?.message || 'Unknown error'
        });
      }
    });

    if (failed.length > 0) {
      logger.warn('⚠️ Some images failed to upload:', failed);
    }

    logger.debug('✅ Batch upload complete:', {
      successful: successful.length,
      failed: failed.length
    });

    return successful;
  }

  /**
   * Upload with retry logic and exponential backoff
   */
  private static async uploadWithRetry(
    file: File,
    imageType: 'profile' | 'portfolio',
    maxAttempts: number,
    baseDelay: number
  ): Promise<{ image: { id: string } | null; error: string | null }> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        logger.debug(`🔄 Upload attempt ${attempt}/${maxAttempts}:`, {
          fileName: file.name
        });

        const result = await robustDirectusApi.uploadImage(file, imageType);

        if (result.error || !result.image) {
          throw new Error(result.error || 'Upload failed');
        }

        return { image: result.image, error: null };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        logger.warn(`⚠️ Upload attempt ${attempt} failed:`, lastError.message);

        // Don't retry on the last attempt
        if (attempt < maxAttempts) {
          const delay = baseDelay * Math.pow(2, attempt - 1); // Exponential backoff
          logger.debug(`⏳ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    return {
      image: null,
      error: lastError?.message || 'Upload failed after all retry attempts'
    };
  }
}

