import { render, screen } from '@testing-library/react';
import { useSession } from 'next-auth/react';
import React from 'react';

import { HomeTemplateInner } from './HomeTemplateInner';
import { useGetPersonalInfoQuery } from '@/libs/services/modules/auth';

jest.mock('next-auth/react', () => ({ useSession: jest.fn(), signOut: jest.fn() }));
jest.mock('@/styles/fonts', () => ({ poppins: { className: '' } }));
jest.mock('@/libs/hooks', () => ({ useAppDispatch: () => jest.fn() }));
jest.mock('@/libs/i18nNavigation', () => ({ usePathname: () => '/' }));
jest.mock('@/libs/services/modules/auth', () => ({
  useGetPersonalInfoQuery: jest.fn(),
  useMarkHuberOnboardingSeenMutation: () => [jest.fn()],
}));
jest.mock('@/libs/store/authentication', () => ({ setAvatarUrl: jest.fn(), setUserInfo: jest.fn() }));
jest.mock('./PublicHeader', () => () => null);
jest.mock('@/app/[locale]/(auth)/_components/Header', () => () => null);
jest.mock('@/app/[locale]/(auth)/_components/MobileBottomNav', () => () => null);
jest.mock('@/app/[locale]/(auth)/_components/FooterWebApp', () => () => null);
jest.mock('@/layouts/webapp/MultipleChatWidget', () => () => null);
jest.mock('@/features/stories/components/FirstBookCreatedModal', () => () => null);
jest.mock('@/features/stories/components/PersonalCalendarModal', () => () => null);
jest.mock('@/features/guide-tour', () => ({ GuideTourGate: () => <div>guide-tour</div> }));

it.each([
  ['a signed-out visitor', { status: 'unauthenticated', data: null }, true],
  ['a session still loading', { status: 'loading', data: null }, false],
  ['a signed-in user', { status: 'authenticated', data: { accessToken: 'token' } }, false],
])('guide tour for %s', (_, session, shown) => {
  jest.mocked(useSession).mockReturnValue(session as never);
  jest.mocked(useGetPersonalInfoQuery).mockReturnValue({} as never);
  render(<HomeTemplateInner>page</HomeTemplateInner>);

  expect(screen.queryByText('guide-tour') !== null).toBe(shown);
});
