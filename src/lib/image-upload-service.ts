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
      // Step 1: Optimize image based on type (with error handling)
      let optimizedResult: OptimizedImageResult;
      let fileToUpload: File = file;
      
      try {
        if (options.type === 'profile') {
          optimizedResult = await optimizeProfileImage(file);
        } else {
          optimizedResult = await optimizePortfolioImage(file);
        }
        
        fileToUpload = optimizedResult.file;
        
        logger.debug('✅ Image optimized:', {
          originalSize: optimizedResult.originalSize,
          optimizedSize: optimizedResult.optimizedSize,
          reduction: `${((optimizedResult.originalSize - optimizedResult.optimizedSize) / optimizedResult.originalSize * 100).toFixed(1)}%`
        });
      } catch (optimizationError) {
        // If optimization fails, log warning and use original file
        logger.warn('⚠️ Image optimization failed, using original file:', optimizationError);
        fileToUpload = file;
        // Create a mock optimized result for logging
        optimizedResult = {
          file: file,
          originalSize: file.size,
          optimizedSize: file.size,
          dimensions: { width: 0, height: 0 },
          format: file.type.split('/')[1] || 'unknown'
        };
      }

      // Step 2: Upload to Directus with retry logic
      const uploadResult = await this.uploadWithRetry(
        fileToUpload,
        options.type === 'profile' ? 'profile' : 'portfolio',
        options.retryAttempts || this.DEFAULT_RETRY_ATTEMPTS,
        options.retryDelay || this.DEFAULT_RETRY_DELAY
      );

      if (!uploadResult.image?.id) {
        const errorMsg = uploadResult.error || 'Failed to upload image';
        logger.error('❌ Upload failed:', errorMsg);
        throw new Error(errorMsg);
      }

      // Step 3: Construct image URL
      const directusUrl = import.meta.env.VITE_DIRECTUS_URL || '';
      // Remove trailing slash if present
      const baseUrl = directusUrl.replace(/\/$/, '');
      const imageUrl = `${baseUrl}/assets/${uploadResult.image.id}`;

      const uploadTime = performance.now() - startTime;
      
      // Get dimensions from optimized result or try to get from image metadata
      const dimensions = optimizedResult.dimensions.width > 0 && optimizedResult.dimensions.height > 0
        ? optimizedResult.dimensions
        : { width: 0, height: 0 };
      
      logger.debug('✅ Image upload complete:', {
        imageId: uploadResult.image.id,
        url: imageUrl,
        dimensions,
        size: optimizedResult.optimizedSize,
        format: optimizedResult.format,
        totalTime: `${uploadTime.toFixed(0)}ms`
      });

      return {
        id: uploadResult.image.id,
        url: imageUrl,
        dimensions,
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
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type
        });

        const result = await robustDirectusApi.uploadImage(file, imageType);

        if (result.error || !result.image) {
          const errorMsg = result.error || 'Upload failed - no image returned';
          logger.error(`❌ Upload attempt ${attempt} failed:`, errorMsg);
          throw new Error(errorMsg);
        }

        // Validate that we have an ID
        if (!result.image.id) {
          logger.error(`❌ Upload attempt ${attempt} failed: Image uploaded but no ID returned`, result.image);
          throw new Error('Upload succeeded but no image ID was returned');
        }

        logger.debug(`✅ Upload attempt ${attempt} succeeded:`, {
          imageId: result.image.id,
          fileName: result.image.filename_download || result.image.title
        });

        return { image: result.image, error: null };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        logger.warn(`⚠️ Upload attempt ${attempt}/${maxAttempts} failed:`, {
          error: lastError.message,
          fileName: file.name,
          attempt
        });

        // Don't retry storage service errors - they are persistent and the underlying
        // uploadImage function already does its own retry for these
        const isStorageError = lastError.message.includes('storage service') || 
                              lastError.message.includes('Service "files"') ||
                              lastError.message.includes("Couldn't save file");
        if (isStorageError) {
          logger.error('❌ Storage service is unavailable, stopping retries early');
          break;
        }

        // Don't retry on the last attempt
        if (attempt < maxAttempts) {
          const delay = baseDelay * Math.pow(2, attempt - 1); // Exponential backoff
          logger.debug(`⏳ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          logger.error(`❌ All ${maxAttempts} upload attempts failed for file:`, file.name);
        }
      }
    }

    const finalError = lastError?.message || 'Upload failed after all retry attempts';
    logger.error('❌ Upload failed after all retries:', {
      fileName: file.name,
      error: finalError,
      attempts: maxAttempts
    });

    return {
      image: null,
      error: finalError
    };
  }
}

