'use client';

import Image, { ImageProps } from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { ImageOff } from 'lucide-react';

interface OptimizedImageProps extends Omit<ImageProps, 'onError' | 'onLoad'> {
  fallback?: string;
  showSkeleton?: boolean;
}

export function OptimizedImage({
  src,
  alt,
  className,
  fallback,
  showSkeleton = true,
  ...props
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoad = () => {
    setIsLoading(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (hasError) {
    if (fallback) {
      return (
        <Image
          src={fallback}
          alt={alt}
          className={className}
          {...props}
        />
      );
    }
    
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-muted text-muted-foreground',
          className
        )}
        style={{ width: props.width, height: props.height }}
      >
        <ImageOff className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="relative">
      {showSkeleton && isLoading && (
        <Skeleton
          className={cn('absolute inset-0', className)}
          style={{ width: props.width, height: props.height }}
        />
      )}
      <Image
        src={src}
        alt={alt}
        className={cn(
          className,
          isLoading && 'opacity-0',
          'transition-opacity duration-300'
        )}
        onLoad={handleLoad}
        onError={handleError}
        loading="lazy"
        {...props}
      />
    </div>
  );
}

// ========================================
// Avatar with fallback
// ========================================
interface AvatarImageProps {
  src?: string | null;
  alt: string;
  fallbackText?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function AvatarImage({
  src,
  alt,
  fallbackText,
  size = 'md',
  className,
}: AvatarImageProps) {
  const [hasError, setHasError] = useState(false);
  
  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
    xl: 'h-16 w-16 text-lg',
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (!src || hasError) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-full bg-primary text-primary-foreground font-medium',
          sizeClasses[size],
          className
        )}
      >
        {fallbackText ? getInitials(fallbackText) : alt?.[0]?.toUpperCase() || '?'}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={size === 'sm' ? 32 : size === 'md' ? 40 : size === 'lg' ? 48 : 64}
      height={size === 'sm' ? 32 : size === 'md' ? 40 : size === 'lg' ? 48 : 64}
      className={cn('rounded-full object-cover', sizeClasses[size], className)}
      onError={() => setHasError(true)}
    />
  );
}
