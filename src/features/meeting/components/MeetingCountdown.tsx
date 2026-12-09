'use client';

import { useTranslations } from 'next-intl';
import { Clock } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';

const WARNING_SECONDS = 5 * 60;

export function MeetingCountdown({ endedAt }: { endedAt?: string }) {
  const t = useTranslations('Reading.AgoraMeeting');
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    const deadline = endedAt ? new Date(endedAt).getTime() : Number.NaN;
    if (!Number.isFinite(deadline)) {
      setSecondsLeft(null);
      return undefined;
    }

    const update = () => setSecondsLeft(Math.ceil((deadline - Date.now()) / 1000));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [endedAt]);

  if (secondsLeft === null || secondsLeft <= 0 || secondsLeft > WARNING_SECONDS) {
    return null;
  }

  const time = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;
  return (
    <div className="mx-auto flex max-w-full items-center justify-center gap-2 rounded-xl bg-amber-100 px-3 py-2 text-center text-xs font-medium text-amber-950 sm:text-sm" role="timer" aria-label={t('countdown_label')}>
      <Clock size={18} className="shrink-0" aria-hidden="true" />
      <span>{t('countdown_warning', { time })}</span>
    </div>
  );
}
