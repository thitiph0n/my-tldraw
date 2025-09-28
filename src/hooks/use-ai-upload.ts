'use client';

import { useState, useCallback } from 'react';

interface UseAiUploadOptions {
  onSuccess?: (imageUrl: string) => void;
  onError?: (error: string) => void;
}

interface UseAiUploadReturn {
  uploadImage: (file: File) => Promise<string>;
  isUploading: boolean;
  progress: number;
  error: string | null;
  clearError: () => void;
}

export function useAiUpload(notebookId: string, options: UseAiUploadOptions = {}): UseAiUploadReturn {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const validateFile = (file: File): string | null => {
    // Check file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      return 'Please upload a PNG, JPG, or SVG image.';
    }

    // Check file size (5MB limit)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return 'File size must be less than 5MB.';
    }

    return null;
  };

  const uploadImage = useCallback(async (file: File): Promise<string> => {
    // Validate file
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      options.onError?.(validationError);
      throw new Error(validationError);
    }

    setIsUploading(true);
    setProgress(0);
    setError(null);

    try {
      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('notebookId', notebookId);

      // Create XMLHttpRequest for progress tracking
      return new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        // Track upload progress
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progressPercent = Math.round((event.loaded / event.total) * 100);
            setProgress(progressPercent);
          }
        });

        // Handle completion
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              if (response.success && response.imageUrl) {
                setProgress(100);
                options.onSuccess?.(response.imageUrl);
                resolve(response.imageUrl);
              } else {
                const errorMessage = response.error || 'Upload failed';
                setError(errorMessage);
                options.onError?.(errorMessage);
                reject(new Error(errorMessage));
              }
            } catch (parseError) {
              const errorMessage = 'Invalid response from server';
              setError(errorMessage);
              options.onError?.(errorMessage);
              reject(new Error(errorMessage));
            }
          } else {
            const errorMessage = `Upload failed: ${xhr.statusText}`;
            setError(errorMessage);
            options.onError?.(errorMessage);
            reject(new Error(errorMessage));
          }
        });

        // Handle errors
        xhr.addEventListener('error', () => {
          const errorMessage = 'Network error during upload';
          setError(errorMessage);
          options.onError?.(errorMessage);
          reject(new Error(errorMessage));
        });

        // Handle timeout
        xhr.addEventListener('timeout', () => {
          const errorMessage = 'Upload timeout - please try again';
          setError(errorMessage);
          options.onError?.(errorMessage);
          reject(new Error(errorMessage));
        });

        // Configure request
        xhr.timeout = 30000; // 30 second timeout
        xhr.open('POST', '/api/ai/upload-image');

        // Send request
        xhr.send(formData);
      });
    } catch (error) {
      console.error('Upload error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      setError(errorMessage);
      options.onError?.(errorMessage);
      throw error;
    } finally {
      setIsUploading(false);
      // Keep progress at 100% for a moment to show completion
      setTimeout(() => setProgress(0), 1000);
    }
  }, [notebookId, options]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    uploadImage,
    isUploading,
    progress,
    error,
    clearError,
  };
}