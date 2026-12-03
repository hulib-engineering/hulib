import { render } from '@testing-library/react';
import React from 'react';

import GuideTourIllustration from './GuideTourIllustration';
import { GUIDE_TOUR_STEPS } from '@/features/guide-tour/constants';

it.each(GUIDE_TOUR_STEPS.map(step => [step.id, step]))('%s gives desktop its own picture', (_, step) => {
  const { container } = render(<GuideTourIllustration step={step} />);

  // An empty srcset makes the browser skip <source> and stretch the mobile picture on desktop.
  expect(container.querySelector('source')?.getAttribute('srcset')).toContain(step.image.src.split('/').pop());
});
