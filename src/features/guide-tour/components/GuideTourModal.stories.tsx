import type { Meta, StoryObj } from '@storybook/react';
import { NextIntlClientProvider } from 'next-intl';
import React from 'react';

import GuideTourModal from './GuideTourModal';
import viMessages from '@/locales/vi.json';

const meta = {
  title: 'GuideTour/GuideTourModal',
  component: GuideTourModal,
  decorators: [
    Story => (
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <Story />
      </NextIntlClientProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    nextjs: { appDirectory: true },
  },
  args: {
    open: true,
    onClose: () => {},
  },
} satisfies Meta<typeof GuideTourModal>;

export default meta;
type Story = StoryObj<typeof GuideTourModal>;

export const Default: Story = {};
