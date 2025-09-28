import { z } from 'zod';

// Image processing configuration
const IMAGE_CONFIG = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'],
  MAX_DIMENSION: 2048, // Max width or height in pixels
} as const;

// Validation schemas
export const imageProcessingRequestSchema = z.object({
  file: z.instanceof(File),
  maxSize: z.number().optional().default(IMAGE_CONFIG.MAX_SIZE),
  maxDimension: z.number().optional().default(IMAGE_CONFIG.MAX_DIMENSION),
  quality: z.number().min(0.1).max(1).optional().default(0.8),
});

export const processedImageSchema = z.object({
  url: z.string(),
  width: z.number(),
  height: z.number(),
  size: z.number(),
  type: z.string(),
  processedSize: z.number().optional(),
  resized: z.boolean().default(false),
});

export type ImageProcessingRequest = z.infer<typeof imageProcessingRequestSchema>;
export type ProcessedImage = z.infer<typeof processedImageSchema>;

interface ImageProcessingError extends Error {
  code: 'INVALID_TYPE' | 'TOO_LARGE' | 'PROCESSING_FAILED' | 'UNSUPPORTED_FORMAT';
}

export class ImageProcessor {
  /**
   * Validate image file type and size
   */
  static validateImage(file: File): void {
    // Validate file type
    if (!(IMAGE_CONFIG.ALLOWED_TYPES as readonly string[]).includes(file.type)) {
      const error = new Error(`Unsupported file type: ${file.type}. Allowed types: ${IMAGE_CONFIG.ALLOWED_TYPES.join(', ')}`) as ImageProcessingError;
      error.code = 'INVALID_TYPE';
      throw error;
    }

    // Validate file size
    if (file.size > IMAGE_CONFIG.MAX_SIZE) {
      const error = new Error(`File size (${Math.round(file.size / 1024 / 1024)}MB) exceeds maximum allowed size (${Math.round(IMAGE_CONFIG.MAX_SIZE / 1024 / 1024)}MB)`) as ImageProcessingError;
      error.code = 'TOO_LARGE';
      throw error;
    }
  }

  /**
   * Get image dimensions without loading the full image
   */
  static async getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        const error = new Error('Failed to load image for dimension detection') as ImageProcessingError;
        error.code = 'PROCESSING_FAILED';
        reject(error);
      };

      img.src = url;
    });
  }

  /**
   * Resize image if it exceeds maximum dimensions
   */
  static async resizeImage(
    file: File,
    maxDimension: number = IMAGE_CONFIG.MAX_DIMENSION,
    quality: number = 0.8
  ): Promise<{ blob: Blob; resized: boolean; dimensions: { width: number; height: number } }> {
    const { width: originalWidth, height: originalHeight } = await this.getImageDimensions(file);

    // Check if resizing is needed
    if (originalWidth <= maxDimension && originalHeight <= maxDimension) {
      return {
        blob: file,
        resized: false,
        dimensions: { width: originalWidth, height: originalHeight },
      };
    }

    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        const error = new Error('Canvas 2D context not available') as ImageProcessingError;
        error.code = 'PROCESSING_FAILED';
        reject(error);
        return;
      }

      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);

        // Calculate new dimensions maintaining aspect ratio
        let { width, height } = { width: originalWidth, height: originalHeight };
        if (width > height) {
          if (width > maxDimension) {
            height = (height * maxDimension) / width;
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = (width * maxDimension) / height;
            height = maxDimension;
          }
        }

        // Set canvas dimensions
        canvas.width = width;
        canvas.height = height;

        // Draw resized image
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to blob
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              const error = new Error('Failed to create resized image blob') as ImageProcessingError;
              error.code = 'PROCESSING_FAILED';
              reject(error);
              return;
            }

            resolve({
              blob,
              resized: true,
              dimensions: { width, height },
            });
          },
          file.type === 'image/png' ? 'image/png' : 'image/jpeg',
          quality
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        const error = new Error('Failed to load image for resizing') as ImageProcessingError;
        error.code = 'PROCESSING_FAILED';
        reject(error);
      };

      img.src = url;
    });
  }

  /**
   * Convert image to base64 data URL
   */
  static async imageToBase64(file: File | Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          const error = new Error('Failed to convert image to base64') as ImageProcessingError;
          error.code = 'PROCESSING_FAILED';
          reject(error);
        }
      };

      reader.onerror = () => {
        const error = new Error('FileReader error during base64 conversion') as ImageProcessingError;
        error.code = 'PROCESSING_FAILED';
        reject(error);
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Process image for AI analysis (validate, resize if needed, convert to appropriate format)
   */
  static async processImageForAI(request: ImageProcessingRequest): Promise<ProcessedImage> {
    const validatedRequest = imageProcessingRequestSchema.parse(request);
    const { file, maxSize, maxDimension, quality } = validatedRequest;

    try {
      // Validate the image
      this.validateImage(file);

      // Resize if necessary
      const { blob, resized, dimensions } = await this.resizeImage(file, maxDimension, quality);

      // Check if processed size is acceptable
      if (blob.size > maxSize) {
        // Try with lower quality if still too large
        if (quality > 0.3) {
          return this.processImageForAI({
            ...request,
            quality: Math.max(0.3, quality - 0.2),
          });
        }

        const error = new Error(`Processed image size (${Math.round(blob.size / 1024)}KB) still exceeds limit after compression`) as ImageProcessingError;
        error.code = 'TOO_LARGE';
        throw error;
      }

      // Convert to base64 for AI processing
      const base64Url = await this.imageToBase64(blob);

      return {
        url: base64Url,
        width: dimensions.width,
        height: dimensions.height,
        size: file.size,
        type: file.type,
        processedSize: blob.size,
        resized,
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }

      const processingError = new Error(`Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`) as ImageProcessingError;
      processingError.code = 'PROCESSING_FAILED';
      throw processingError;
    }
  }

  /**
   * Extract text content from SVG images (useful for diagram analysis)
   */
  static async extractSVGText(file: File): Promise<string[]> {
    if (file.type !== 'image/svg+xml') {
      return [];
    }

    try {
      const svgContent = await file.text();
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgContent, 'image/svg+xml');

      // Extract text from <text> elements
      const textElements = svgDoc.querySelectorAll('text');
      return Array.from(textElements).map(el => el.textContent || '').filter(text => text.trim());
    } catch (error) {
      console.error('Error extracting SVG text:', error);
      return [];
    }
  }

  /**
   * Generate thumbnail for image preview
   */
  static async generateThumbnail(file: File, maxSize: number = 150): Promise<string> {
    const { blob } = await this.resizeImage(file, maxSize, 0.7);
    return this.imageToBase64(blob);
  }

  /**
   * Validate image before upload (client-side validation)
   */
  static validateForUpload(file: File): { valid: boolean; error?: string } {
    try {
      this.validateImage(file);
      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Unknown validation error',
      };
    }
  }
}