'use client';

import { useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface UseFileUploadOptions {
  bucket: string;
  path?: string;
  onSuccess?: (url: string, path: string) => void | Promise<void>;
  onError?: (error: Error) => void;
  maxSize?: number; // in bytes, default 100MB
  allowedTypes?: string[]; // e.g., ['image/png', 'image/jpeg', 'application/pdf']
  showToast?: boolean;
  multiple?: boolean; // Support multiple file uploads
}

interface UseFileUploadResult {
  upload: (file: File) => Promise<{ url: string; path: string } | null>;
  uploadMultiple: (files: File[]) => Promise<Array<{ url: string; path: string } | null>>;
  remove: (filePath: string) => Promise<void>;
  getPublicUrl: (filePath: string) => string;
  isUploading: boolean;
  progress: number;
  error: Error | null;
}

export function useFileUpload(
  options?: UseFileUploadOptions
): UseFileUploadResult {
  const supabase = createBrowserClient();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);

  if (!options?.bucket) {
    throw new Error('useFileUpload hook requires bucket in options.');
  }

  const { bucket } = options;

  const showToast = options.showToast !== false; // Default to true
  const maxSize = options.maxSize || 100 * 1024 * 1024; // Default 100MB

  const validateFile = (file: File): boolean => {
    if (file.size > maxSize) {
      const error = new Error(
        `File size is too large. Max size is ${(maxSize / 1024 / 1024).toFixed(0)}MB`
      );
      setError(error);
      if (showToast) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
      }
      if (options.onError) {
        options.onError(error);
      }
      return false;
    }

    if (options.allowedTypes && !options.allowedTypes.includes(file.type)) {
      const error = new Error(`File type not supported: ${file.type}`);
      setError(error);
      if (showToast) {
        toast({
          title: 'Invalid file type',
          description: 'Please upload a supported file type.',
          variant: 'destructive',
        });
      }
      if (options.onError) {
        options.onError(error);
      }
      return false;
    }

    return true;
  };

  const upload = async (
    file: File
  ): Promise<{ url: string; path: string } | null> => {
    if (!validateFile(file)) {
      return null;
    }

    try {
      setIsUploading(true);
      setError(null);
      setProgress(0);

      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 15);
      const fileExt = file.name.split('.').pop();
      const fileName = `${timestamp}_${randomStr}.${fileExt}`;
      const filePath = options.path
        ? `${options.path}/${fileName}`
        : fileName;

      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) return prev;
          return prev + 10;
        });
      }, 100);

      const { data, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      clearInterval(progressInterval);
      setProgress(100);

      if (uploadError) {
        throw uploadError;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(bucket).getPublicUrl(filePath);

      if (showToast) {
        toast({
          title: 'Success',
          description: 'File uploaded successfully',
        });
      }

      if (options.onSuccess) {
        await options.onSuccess(publicUrl, filePath);
      }

      return { url: publicUrl, path: filePath };
    } catch (err) {
      const error = err as Error;
      setError(error);

      if (showToast) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to upload file',
          variant: 'destructive',
        });
      }

      if (options.onError) {
        options.onError(error);
      }

      return null;
    } finally {
      setIsUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const remove = async (filePath: string) => {
    try {
      setError(null);

      const { error: deleteError } = await supabase.storage
        .from(bucket)
        .remove([filePath]);

      if (deleteError) throw deleteError;

      if (showToast) {
        toast({
          title: 'Success',
          description: 'File deleted successfully',
        });
      }
    } catch (err) {
      const error = err as Error;
      setError(error);

      if (showToast) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to delete file',
          variant: 'destructive',
        });
      }

      throw error;
    }
  };

  const getPublicUrl = (filePath: string): string => {
    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return publicUrl;
  };

  const uploadMultiple = async (
    files: File[]
  ): Promise<Array<{ url: string; path: string } | null>> => {
    const results: Array<{ url: string; path: string } | null> = [];

    for (const file of files) {
      const result = await upload(file);
      results.push(result);
    }

    return results;
  };

  return {
    upload,
    uploadMultiple,
    remove,
    getPublicUrl,
    isUploading,
    progress,
    error,
  };
}
