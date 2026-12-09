import { act, render, screen } from '@testing-library/react';

import { MeetingCountdown } from './MeetingCountdown';

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: { time: string }) => values?.time ?? key,
}));

describe('MeetingCountdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-09T10:00:00Z'));
  });

  afterEach(() => jest.useRealTimers());

  it('appears in the last five minutes and stops at the deadline', () => {
    render(<MeetingCountdown endedAt="2026-12-09T10:05:01Z" />);

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();

    act(() => jest.advanceTimersByTime(1000));

    expect(screen.getByRole('timer')).toHaveTextContent('5:00');

    act(() => jest.advanceTimersByTime(299000));

    expect(screen.getByRole('timer')).toHaveTextContent('0:01');

    act(() => jest.advanceTimersByTime(1000));

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('does not show a countdown for an invalid deadline', () => {
    render(<MeetingCountdown endedAt="invalid" />);

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });
});
