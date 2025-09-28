'use client';

import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useAiUpload } from '@/hooks/use-ai-upload';
import {
  UploadIcon,
  ImageIcon,
  XIcon,
  CheckIcon,
  AlertCircleIcon,
  LoaderIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface AiImageUploadProps {
  notebookId: string;
  onImageUploaded: (imageUrl: string) => void;
  onCancel: () => void;
}

export function AiImageUpload({ notebookId, onImageUploaded, onCancel }: AiImageUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    uploadImage,
    isUploading,
    error,
    clearError,
  } = useAiUpload(notebookId);

  const handleFileSelect = useCallback(async (file: File) => {
    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    try {
      const imageUrl = await uploadImage(file);
      onImageUploaded(imageUrl);
    } catch (error) {
      console.error('Upload failed:', error);
      setPreview(null);
    }
  }, [uploadImage, onImageUploaded]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => file.type.startsWith('image/'));

    if (imageFile) {
      handleFileSelect(imageFile);
    }
  }, [handleFileSelect]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="absolute inset-0 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-lg p-4 z-10">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium text-gray-900 dark:text-gray-100">Upload Image</h3>
        <Button
          onClick={onCancel}
          size="icon"
          variant="ghost"
          className="h-6 w-6"
        >
          <XIcon className="w-4 h-4" />
        </Button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertCircleIcon className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
              <Button
                onClick={clearError}
                size="sm"
                variant="ghost"
                className="mt-1 h-6 px-2 text-red-600 hover:text-red-700"
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      )}

      {preview ? (
        <div className="space-y-4">
          <div className="relative">
            <img
              src={preview}
              alt="Upload preview"
              className="w-full h-32 object-cover rounded-lg border border-gray-200 dark:border-zinc-700"
            />
            {isUploading && (
              <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                <div className="flex items-center gap-2 text-white">
                  <LoaderIcon className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Uploading...</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              size="sm"
              disabled={isUploading}
              className="flex-1"
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              Choose Different Image
            </Button>
            <Button
              onClick={onCancel}
              variant="ghost"
              size="sm"
              disabled={isUploading}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
            isDragOver
              ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
              : "border-gray-300 dark:border-zinc-600 hover:border-gray-400 dark:hover:border-zinc-500",
            isUploading && "pointer-events-none opacity-50"
          )}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleBrowseClick}
        >
          <div className="flex flex-col items-center gap-3">
            {isUploading ? (
              <LoaderIcon className="w-8 h-8 text-blue-600 animate-spin" />
            ) : (
              <UploadIcon className="w-8 h-8 text-gray-400" />
            )}

            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {isUploading ? 'Uploading...' : 'Drop an image here'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {isUploading ? 'Please wait...' : 'or click to browse'}
              </p>
            </div>

            {!isUploading && (
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  handleBrowseClick();
                }}
              >
                Browse Files
              </Button>
            )}
          </div>

          <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            <p>Supports PNG, JPG, SVG • Max 5MB</p>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/svg+xml"
        onChange={handleFileInputChange}
        className="hidden"
      />
    </div>
  );
}