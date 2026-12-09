import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import type { INotificationItemRendererProps } from '../NotificationItemRenderer';
import NotificationRow from '../NotificationRow';
import { notificationConfig } from '../private/config';
import { NotificationType } from '../private/types';
import Button from '@/components/core/button/Button';
import { useAppSelector } from '@/libs/hooks';
import { useRouter } from '@/libs/i18nNavigation';
import { toLocaleDateString } from '@/utils/dateUtils';

const cfg = notificationConfig[NotificationType.WEEKLY_STORY_DIGEST];

/**
 * Weekly roll-up of a Huber's story likes/comments/shares. Tinted and illustration-led so it
 * stands apart from the per-event story notifications; `sender` is the system account, so no avatar.
 */
export default function WeeklyStoryDigestNotificationCard({ notification, onClick }: INotificationItemRendererProps) {
  const t = useTranslations('notifications');
  const locale = useLocale();
  const router = useRouter();
  const userId = useAppSelector(state => state.auth.userInfo?.id);

  if (!notification) {
    return undefined;
  }

  // `stopPropagation`: the button sits inside NotificationRow, itself a <button>.
  const handleOpen = (e?: MouseEvent) => {
    e?.stopPropagation();
    if (onClick) {
      onClick();
    }
    const href = cfg.route?.(Number(userId));
    if (href) {
      router.push(href);
    }
  };

  return (
    <NotificationRow
      onClick={() => handleOpen()}
      seen={notification.seen}
      className="border border-primary-80 bg-primary-98 hover:bg-primary-90"
      avatar={(
        <Image
          src="/assets/images/landing/favorite_book.png"
          alt=""
          width={72}
          height={72}
          className="size-14 rounded-full bg-white object-contain xl:size-[72px]"
        />
      )}
    >
      <p className="font-bold text-primary-60">{t('weekly_story_digest_title')}</p>
      <p className="text-sm font-medium leading-5 tracking-[0.015em] text-neutral-10 xl:text-base xl:leading-6 xl:tracking-[0.005em]">
        {cfg.getMessage(t, notification)}
      </p>
      <p className="text-xs leading-[14px] text-neutral-40 xl:text-sm xl:leading-[22px]">
        {toLocaleDateString(notification.createdAt, locale === 'en' ? 'en-GB' : 'vi-VI')}
      </p>
      <Button size="sm" fullWidth onClick={handleOpen}>
        {t('weekly_story_digest_button')}
      </Button>
    </NotificationRow>
  );
}
