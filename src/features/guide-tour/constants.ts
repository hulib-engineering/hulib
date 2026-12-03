// Guide tour content (Figma: "Guide tour", node 21068:98100). No backend: the copy lives in
// src/locales under GuideTour, the illustrations in public/assets/images/guide-tour.
// Each illustration is the Figma "Image" frame of its step, rendered at 3x (steps 1 and 5 are the original assets).
import type { GuideTourImage, GuideTourStep } from './types';

const image = (name: string, width: number, height: number): GuideTourImage => ({
  src: `/assets/images/guide-tour/${name}`,
  width,
  height,
});

// Wide "Image" frame of steps 3-5 on desktop.
const wide = (name: string) => image(name, 1182, 528);

// "Image" frame of every mobile step after the welcome.
const mobile = (name: string) => image(name, 374, 543);

// "Seen" is remembered on this browser only, in a cookie because logout calls localStorage.clear().
export const GUIDE_TOUR_SEEN_COOKIE = 'guide_tour_seen';

export const GUIDE_TOUR_STEPS: GuideTourStep[] = [
  { id: 'welcome', image: image('step-1.png', 272, 298) },
  {
    id: 'stories',
    // The 480px Figma frame sits in the middle (118px of empty margin each side), so its
    // annotations overflow the text column to the right, as in the design.
    image: image('step-2.png', 716, 492),
    mobileImage: mobile('step-2-mobile.png'),
  },
  { id: 'write_story', image: wide('step-3.png'), mobileImage: mobile('step-3-mobile.png') },
  { id: 'meet_online', image: wide('step-4.png'), mobileImage: mobile('step-4-mobile.png') },
  // SVGs built from the Figma vectors (rings and icons), so they stay sharp at any size.
  { id: 'more_features', image: wide('step-5.svg'), mobileImage: mobile('step-5-mobile.svg') },
];
