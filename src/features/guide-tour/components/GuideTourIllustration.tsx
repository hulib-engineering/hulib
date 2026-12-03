import { getImageProps } from 'next/image';
import type { CSSProperties } from 'react';
import React from 'react';

import { mergeClassnames } from '@/components/core/private/utils';
import type { GuideTourStep } from '@/features/guide-tour/types';

type GuideTourIllustrationProps = {
  step: GuideTourStep;
  hidden?: boolean;
  // Mobile: shrink to the free height between title and description (Figma "Image" is flex-1).
  fill?: boolean;
  className?: string;
};

// Next.js art direction (getImageProps + <picture>): the browser downloads only the picture of the
// current breakpoint (md = 768px). Eager so hidden steps load up front and switching never flashes.
const GuideTourIllustration = ({ step, hidden, fill, className }: GuideTourIllustrationProps) => {
  const { image } = step;
  const mobile = step.mobileImage ?? image;
  const common = { alt: '', loading: 'eager' as const };
  const { props: desktop } = getImageProps({ ...common, ...image });
  const { props: { style, ...mobileProps } } = getImageProps({ ...common, ...mobile });

  return (
    <picture className="contents">
      {/* SVGs skip the image optimizer, so they come back with src only and no srcSet. */}
      <source media="(min-width: 768px)" srcSet={desktop.srcSet ?? desktop.src} width={image.width} height={image.height} />
      <img
        {...mobileProps}
        alt=""
        className={mergeClassnames(
          // Never upscaled; wide desktop pictures overflow the 480px text column, centered.
          'h-auto w-full max-w-[var(--mobile-width)] md:w-[min(var(--desktop-width),calc(100vw-6rem))] md:max-w-none md:shrink-0',
          fill && 'max-md:min-h-0 max-md:flex-1 max-md:object-contain',
          hidden && 'hidden',
          className,
        )}
        style={{ ...style, '--mobile-width': `${mobile.width}px`, '--desktop-width': `${image.width}px` } as CSSProperties}
      />
    </picture>
  );
};

export default GuideTourIllustration;
