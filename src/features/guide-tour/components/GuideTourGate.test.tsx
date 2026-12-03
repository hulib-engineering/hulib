import { fireEvent, render, screen } from '@testing-library/react';
import Cookies from 'js-cookie';
import React from 'react';

import GuideTourGate from './GuideTourGate';
import { GUIDE_TOUR_SEEN_COOKIE, GUIDE_TOUR_STEPS } from '@/features/guide-tour/constants';
import { useRouter } from '@/libs/i18nNavigation';

jest.mock('@/libs/i18nNavigation', () => ({ useRouter: jest.fn() }));
jest.mock('@/styles/fonts', () => ({ poppins: { className: '' } }));

const push = jest.fn();

beforeEach(() => {
  Cookies.remove(GUIDE_TOUR_SEEN_COOKIE);
  jest.mocked(useRouter).mockReturnValue({ push } as never);
});

// jest.setup mocks useTranslations to return the key, so the UI shows GuideTour keys.
const title = (id: string) => `steps.${id}.title`;
const lastStep = GUIDE_TOUR_STEPS[GUIDE_TOUR_STEPS.length - 1]!;

it('walks a first-time visitor through every step, then sends them to login', async () => {
  render(<GuideTourGate />);

  for (const step of GUIDE_TOUR_STEPS.slice(0, -1)) {
    expect(await screen.findByRole('heading', { name: title(step.id) })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'skip' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'continue' }));
  }

  expect(await screen.findByRole('heading', { name: title(lastStep.id) })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'skip' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'start' }));

  expect(push).toHaveBeenCalledWith('/auth/login');
  expect(Cookies.get(GUIDE_TOUR_SEEN_COOKIE)).toBe('1');
});

it('skipping closes the tour without leaving the page', async () => {
  render(<GuideTourGate />);
  fireEvent.click(await screen.findByRole('button', { name: 'skip' }));

  expect(push).not.toHaveBeenCalled();
  expect(Cookies.get(GUIDE_TOUR_SEEN_COOKIE)).toBe('1');
});

it('does not show again once seen', () => {
  Cookies.set(GUIDE_TOUR_SEEN_COOKIE, '1');
  render(<GuideTourGate />);

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
