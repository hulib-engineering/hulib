'use client';

import { signOut, useSession } from 'next-auth/react';
import { type ReactNode, useEffect, useState } from 'react';

import PublicHeader from './PublicHeader';
import { poppins } from '@/styles/fonts';
import { usePathname } from '@/libs/i18nNavigation';
import Header from '@/app/[locale]/(auth)/_components/Header';
import MobileBottomNav from '@/app/[locale]/(auth)/_components/MobileBottomNav';
import FooterWebApp from '@/app/[locale]/(auth)/_components/FooterWebApp';
import { mergeClassnames } from '@/components/core/private/utils';
import MessengerWidget from '@/layouts/webapp/MultipleChatWidget';
import { useAppDispatch } from '@/libs/hooks';
import FirstBookCreatedModal from '@/features/stories/components/FirstBookCreatedModal';
import { GuideTourGate } from '@/features/guide-tour';
import PersonalCalendarModal from '@/features/stories/components/PersonalCalendarModal';
import {
  useGetPersonalInfoQuery,
  useMarkHuberOnboardingSeenMutation,
} from '@/libs/services/modules/auth';
import { setAvatarUrl, setUserInfo } from '@/libs/store/authentication';
import Modal from '@/components/Modal';
import { Role } from '@/types/common';

export default function HomeTemplateInner({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const dispatch = useAppDispatch();

  const isAuthenticated = !!session?.accessToken;

  const { data: personalInfo, error: personalInfoError } = useGetPersonalInfoQuery(undefined, {
    skip: !isAuthenticated,
  });
  const [markSeen] = useMarkHuberOnboardingSeenMutation();

  const [isFirstBookModalOpen, setIsFirstBookModalOpen] = useState(false);
  const [isPersonalCalendarModalOpen, setIsPersonalCalendarModalOpen] = useState(false);

  useEffect(() => {
    if (personalInfoError && 'status' in personalInfoError && personalInfoError.status === 401) {
      dispatch(setUserInfo({}));
      dispatch(setAvatarUrl(undefined));
      signOut({ redirect: false });
      return;
    }

    if (personalInfo) {
      dispatch(setUserInfo(personalInfo));
      dispatch(setAvatarUrl(personalInfo.photo));
      // Compare by id: the API names the role "humanBook", not "Huber".
      if (personalInfo?.role?.id === Role.HUBER && !personalInfo?.hasSeenHuberOnboarding) {
        setIsFirstBookModalOpen(true);
      }
    }
  }, [personalInfo, personalInfoError, dispatch]);

  const handleCloseModal = () => {
    setIsFirstBookModalOpen(false);
    markSeen(personalInfo?.id);
  };

  const handleClosePSModal = () => {
    setIsPersonalCalendarModalOpen(false);
  };

  if (isAuthenticated) {
    return (
      <div className={mergeClassnames(poppins.className, 'relative antialiased h-screen flex flex-col')} style={pathname.includes('messages') ? { height: '100dvh' } : undefined}>
        <div className="flex size-full flex-col overflow-hidden">
          <Header />
          <main className={mergeClassnames('min-h-0 flex-1 overflow-x-hidden bg-neutral-98', !pathname.includes('messages') && 'overflow-y-auto pb-14 lg:pb-0')}>
            <div className={mergeClassnames('bg-neutral-98', pathname.includes('messages') ? 'h-full' : 'min-h-[calc(100vh-410px)]')}>
              {children}
            </div>
            {!pathname.includes('messages') && <FooterWebApp />}
          </main>
          {!pathname.includes('messages') && <MobileBottomNav />}
          {!pathname.includes('messages') && <MessengerWidget />}
        </div>
        {/* FirstBookCreatedModal */}
        <Modal
          open={isFirstBookModalOpen}
          onClose={handleCloseModal}
        >
          <Modal.Backdrop />
          <Modal.Panel className="w-full shadow-none lg:w-5/6 lg:max-w-6xl">
            <FirstBookCreatedModal
              onClose={handleCloseModal}
            />
          </Modal.Panel>
        </Modal>
        {/* PersonalCalendarModal */}
        <Modal
          open={isPersonalCalendarModalOpen}
          onClose={handleClosePSModal}
        >
          <Modal.Backdrop />
          <Modal.Panel className="w-full shadow-none lg:w-5/6 lg:max-w-6xl">
            <PersonalCalendarModal
              onClose={handleClosePSModal}
            />
          </Modal.Panel>
        </Modal>
      </div>
    );
  }

  return (
    <div className={mergeClassnames(poppins.className, 'relative antialiased min-h-screen flex flex-col')}>
      <PublicHeader />
      <main className="flex-1 overflow-x-hidden bg-neutral-98 pt-14 lg:pt-16">
        <div className="min-h-[calc(100vh-410px)]">
          {children}
        </div>
        <FooterWebApp />
      </main>
      {status === 'unauthenticated' && <GuideTourGate />}
    </div>
  );
}

export { HomeTemplateInner };
