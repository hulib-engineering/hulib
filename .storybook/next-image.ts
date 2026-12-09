// Storybook 7's image wrapper omits named exports from next/image.
// Keep its component mock while forwarding Next.js's real art-direction helper.
export { default } from '@storybook/nextjs/dist/images/next-image';
export { getImageProps } from 'next/dist/shared/lib/image-external';
