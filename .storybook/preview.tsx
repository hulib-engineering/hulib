import '../src/styles/global.css';

import { SessionProvider } from 'next-auth/react';
import type { Preview } from '@storybook/react';
import { NextIntlClientProvider } from 'next-intl';

import messages from '@/locales/en.json';

const mockSession = {
  expires: '9999-12-31T23:59:59.999Z',
};

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
  },
  decorators: [Story => (
    <NextIntlClientProvider locale="en" messages={messages}>
      <SessionProvider session={mockSession} refetchInterval={0} refetchOnWindowFocus={false}>
        <Story />
      </SessionProvider>
    </NextIntlClientProvider>
  )],
};

export default preview;
