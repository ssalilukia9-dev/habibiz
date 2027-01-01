import React, { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

interface MarketImageFrameProps {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  iconSize?: number;
  loading?: 'lazy' | 'eager';
  /** Shows a subtle blurred ambient background so portrait, wide, square, and transparent images fill the card cleanly without cropping */
  ambient?: boolean;
  /** Optional subtle inner padding so logos / transparent stickers breathe cleanly */
  padded?: boolean;
  fallback?: React.ReactNode;
}

export default function MarketImageFrame({
  src,
  alt,
  className = '',
  imgClassName = '',
  iconSize = 28,
  loading = 'lazy',
  ambient = false,
  padded = false,
  fallback,
}: MarketImageFrameProps) {
  const [hasError, setHasError] = useState(false);
  const cleanSrc = typeof src === 'string' ? src.trim() : '';

  useEffect(() => {
    setHasError(false);
  }, [cleanSrc]);

  if (!cleanSrc || hasError) {
    return (
      <div className={`relative w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-900/70 text-slate-400 dark:text-slate-600 ${className}`}>
        {fallback ?? <Package size={iconSize} className="opacity-45" />}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-slate-100 dark:bg-slate-900/70 ${className}`}>
      {ambient && (
        <img
          src={cleanSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          loading={loading}
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover scale-125 blur-xl opacity-30 pointer-events-none select-none"
        />
      )}
      <div className={`relative z-10 w-full h-full flex items-center justify-center ${padded ? 'p-1.5' : ''}`}>
        <img
          src={cleanSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={loading}
          decoding="async"
          onError={() => setHasError(true)}
          className={`w-full h-full object-contain ${imgClassName}`}
        />
      </div>
    </div>
  );
}
