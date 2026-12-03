import React from 'react';

import { mergeClassnames } from '@/components/core/private/utils';

type GuideTourStepIndicatorProps = {
  total: number;
  current: number;
  label: string;
};

const GuideTourStepIndicator = ({ total, current, label }: GuideTourStepIndicatorProps) => (
  <div
    role="img"
    aria-label={label}
    className="absolute left-1/2 top-8 flex items-center gap-1 -translate-x-1/2 md:top-[38px]"
  >
    {Array.from({ length: total }, (_, index) => (
      <span
        key={index}
        className={mergeClassnames(
          'h-3 rounded-full transition-all',
          index === current ? 'w-4 bg-[#1D65F9]' : 'w-3 bg-[#F5F4F1]',
        )}
      />
    ))}
  </div>
);

export default GuideTourStepIndicator;
