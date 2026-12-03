'use client';

import Cookies from 'js-cookie';
import React, { useEffect, useState } from 'react';

import GuideTourModal from '@/features/guide-tour/components/GuideTourModal';
import { GUIDE_TOUR_SEEN_COOKIE } from '@/features/guide-tour/constants';
import { useRouter } from '@/libs/i18nNavigation';

// Mount only for visitors who are not signed in.
const GuideTourGate = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!Cookies.get(GUIDE_TOUR_SEEN_COOKIE)) {
      setOpen(true);
    }
  }, []);

  const markSeen = () => {
    setOpen(false);
    Cookies.set(GUIDE_TOUR_SEEN_COOKIE, '1', { expires: 365 * 5, sameSite: 'lax' });
  };

  const handleComplete = () => {
    markSeen();
    router.push('/auth/login');
  };

  return <GuideTourModal open={open} onClose={markSeen} onComplete={handleComplete} />;
};

export default GuideTourGate;
