import { useState, useCallback } from 'react';
import { logger } from '@/utils/logger';

export interface ImageValidationError {
  type: 'file_type' | 'file_size' | 'dimensions' | 'aspect_ratio' | 'unknown';
  message: string;
}

export interface ImageValidationOptions {
  maxSize?: number; // in bytes (default: 5MB)
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  aspectRatio?: number; // width/height ratio
  allowedTypes?: string[]; // MIME types
}

const DEFAULT_MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Hook for image validation with user-friendly error messages
 */
export const useImageValidation = (options: ImageValidationOptions = {}) => {
  const [errors, setErrors] = useState<ImageValidationError[]>([]);

  const validateFile = useCallback(async (file: File): Promise<boolean> => {
    const validationErrors: ImageValidationError[] = [];

    // File type validation
    const allowedTypes = options.allowedTypes || ALLOWED_IMAGE_TYPES;
    if (!allowedTypes.includes(file.type)) {
      validationErrors.push({
        type: 'file_type',
        message: `Invalid file type. Please upload an image file (${allowedTypes.map(t => t.split('/')[1]).join(', ')})`
      });
      setErrors(validationErrors);
      return false;
    }

    // File size validation
    const maxSize = options.maxSize || DEFAULT_MAX_SIZE;
    if (file.size > maxSize) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      const maxMB = (maxSize / (1024 * 1024)).toFixed(0);
      validationErrors.push({
        type: 'file_size',
        message: `Image is too large (${sizeMB}MB). Maximum size is ${maxMB}MB`
      });
      setErrors(validationErrors);
      return false;
    }

    // Dimension validation (requires loading image)
    if (options.minWidth || options.minHeight || options.maxWidth || options.maxHeight || options.aspectRatio) {
      try {
        const dimensions = await getImageDimensions(file);
        
        if (options.minWidth && dimensions.width < options.minWidth) {
          validationErrors.push({
            type: 'dimensions',
            message: `Image width is too small (${dimensions.width}px). Minimum width is ${options.minWidth}px`
          });
        }

        if (options.minHeight && dimensions.height < options.minHeight) {
          validationErrors.push({
            type: 'dimensions',
            message: `Image height is too small (${dimensions.height}px). Minimum height is ${options.minHeight}px`
          });
        }

        if (options.maxWidth && dimensions.width > options.maxWidth) {
          validationErrors.push({
            type: 'dimensions',
            message: `Image width is too large (${dimensions.width}px). Maximum width is ${options.maxWidth}px`
          });
        }

        if (options.maxHeight && dimensions.height > options.maxHeight) {
          validationErrors.push({
            type: 'dimensions',
            message: `Image height is too large (${dimensions.height}px). Maximum height is ${options.maxHeight}px`
          });
        }

        // Aspect ratio validation
        if (options.aspectRatio) {
          const actualRatio = dimensions.width / dimensions.height;
          const tolerance = 0.1; // 10% tolerance
          const minRatio = options.aspectRatio * (1 - tolerance);
          const maxRatio = options.aspectRatio * (1 + tolerance);

          if (actualRatio < minRatio || actualRatio > maxRatio) {
            validationErrors.push({
              type: 'aspect_ratio',
              message: `Image aspect ratio doesn't match. Expected ratio: ${options.aspectRatio.toFixed(2)}:1`
            });
          }
        }
      } catch (error) {
        logger.error('❌ Failed to validate image dimensions:', error);
        validationErrors.push({
          type: 'unknown',
          message: 'Failed to validate image. Please try another file.'
        });
      }
    }

    setErrors(validationErrors);
    return validationErrors.length === 0;
  }, [options]);

  const validateFiles = useCallback(async (files: File[]): Promise<boolean> => {
    const results = await Promise.all(files.map(file => validateFile(file)));
    return results.every(result => result === true);
  }, [validateFile]);

  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);

  return {
    validateFile,
    validateFiles,
    errors,
    clearErrors,
    hasErrors: errors.length > 0
  };
};

/**
 * Get image dimensions from file
 */
const getImageDimensions = (file: File): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({
        width: img.width,
        height: img.height
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
};

