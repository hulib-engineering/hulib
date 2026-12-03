import fs from 'node:fs';
import path from 'node:path';

import { GUIDE_TOUR_STEPS } from './constants';

it('every guide tour image exists in public/', () => {
  const sources = GUIDE_TOUR_STEPS.flatMap(step => [step.image, step.mobileImage ?? step.image]).map(image => image.src);

  const missing = sources.filter(src => !fs.existsSync(path.join(process.cwd(), 'public', src)));

  expect(missing).toEqual([]);
});
