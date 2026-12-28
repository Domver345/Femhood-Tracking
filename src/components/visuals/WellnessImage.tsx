import React, { useState } from 'react';
import { cn } from '../../lib/utils.ts';

interface WellnessImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackTone?: 'rose' | 'lavender' | 'sage' | 'cream';
  fallbackLabel?: string;
}

const FALLBACK_GRADIENTS: Record<NonNullable<WellnessImageProps['fallbackTone']>, string> = {
  rose: 'from-[#FFF1F4] via-[#FCE4EB] to-[#F8D0DC]',
  lavender: 'from-[#F7F3FC] via-[#EAE3F8] to-[#DFD3F3]',
  sage: 'from-[#F4FAF4] via-[#DDEBDD] to-[#CBE0CB]',
  cream: 'from-[#FFF9F6] via-[#FFF1F4] to-[#EAE3F8]/70',
};

export const WellnessImage: React.FC<WellnessImageProps> = ({
  src,
  alt,
  className,
  imgClassName,
  fallbackTone = 'rose',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex h-full w-full flex-col items-center justify-center bg-gradient-to-br p-4 text-center',
          FALLBACK_GRADIENTS[fallbackTone],
          className,
        )}
      >
        <svg viewBox="0 0 64 64" className="h-12 w-12 text-[#B83257]/55" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 4" />
          <path
            d="M32 16c-5 8-5 18 0 26 5-8 5-18 0-26Z"
            fill="#FCE4EB"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M32 42c-7-3-13-10-14-18 7 3 13 10 14 18Zm0 0c7-3 13-10 14-18-7 3-13 10-14 18Z"
            fill="#DDEBDD"
            stroke="#396142"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
        </svg>
        {fallbackLabel && (
          <p className="mt-2 font-display text-xs text-[#6A4E58]">{fallbackLabel}</p>
        )}
      </div>
    );
  }

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-[#FFF9F6]', className)}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('h-full w-full object-cover', imgClassName)}
      />
    </div>
  );
};
