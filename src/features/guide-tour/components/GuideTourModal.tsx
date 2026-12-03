'use client';

import { Dialog } from '@headlessui/react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

import GuideTourIllustration from './GuideTourIllustration';
import GuideTourStepIndicator from './GuideTourStepIndicator';
import Button from '@/components/core/button/Button';
import { mergeClassnames } from '@/components/core/private/utils';
import Modal from '@/components/Modal';
import { GUIDE_TOUR_STEPS } from '@/features/guide-tour/constants';

type GuideTourModalProps = {
  open: boolean;
  onClose: () => void;
  onComplete?: () => void;
};

const GuideTourModal = ({
  open,
  onClose,
  onComplete,
}: GuideTourModalProps) => {
  const t = useTranslations('GuideTour');
  const [stepIndex, setStepIndex] = useState(0);

  const steps = GUIDE_TOUR_STEPS;
  const step = steps[stepIndex];
  if (!step) {
    return null;
  }

  const isWelcome = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  const handleClose = () => {
    setStepIndex(0);
    onClose();
  };

  const handleNext = () => {
    if (!isLast) {
      setStepIndex(stepIndex + 1);
      return;
    }
    setStepIndex(0);
    (onComplete ?? onClose)();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <Modal.Backdrop />
      <Modal.Panel
        className={mergeClassnames(
          'relative flex flex-col items-center overflow-hidden rounded-2xl pb-9 pt-[76px]',
          'max-md:-m-1 max-md:w-[calc(100%+0.5rem)]',
          isWelcome
            ? 'max-md:min-h-[calc(100dvh-1.5rem)] md:max-w-[588px]'
            : 'max-md:h-[calc(100dvh-1.5rem)] md:max-w-[1244px] md:pb-[76px]',
        )}
      >
        {/* The welcome step is an intro, so it is not counted in the indicator */}
        {!isWelcome && (
          <GuideTourStepIndicator
            total={steps.length - 1}
            current={stepIndex - 1}
            label={t('progress', { current: stepIndex, total: steps.length - 1 })}
          />
        )}
        {!isLast && (
          <Button
            variant="ghost"
            className="absolute right-[17px] top-4 text-primary-hover"
            onClick={handleClose}
          >
            {t('skip')}
          </Button>
        )}

        <div
          className={mergeClassnames(
            'flex w-full flex-col items-center gap-2 px-4 text-center max-md:min-h-0 max-md:flex-1 md:w-[480px] md:px-0',
            // Figma mobile: title, picture and description touch; the CTA sits 24px below them.
            !isWelcome && 'max-md:gap-0',
          )}
        >
          {/* Every step stays mounted so all pictures load when the tour opens; only the current one shows. */}
          {steps.map((each, index) => (
            <GuideTourIllustration
              key={each.id}
              step={each}
              hidden={index !== stepIndex}
              fill={index !== 0}
              // The welcome mascot sits under the top padding; the space below it stays empty on mobile.
              className={mergeClassnames(index === 0 && 'mb-6 md:mb-2')}
            />
          ))}
          <Dialog.Title
            className={mergeClassnames(
              'text-[28px] font-medium leading-9 tracking-[-2%] text-primary-hover',
              isWelcome ? 'max-w-[338px]' : 'max-md:order-first',
            )}
          >
            {t(`steps.${step.id}.title`)}
          </Dialog.Title>
          <p
            className={mergeClassnames(
              // 338px on mobile for every step, as in Figma; desktop uses the 480px column.
              'text-base leading-6 tracking-[0.5%] text-black max-md:max-w-[338px]',
              isWelcome && 'max-w-[338px] max-md:mt-2',
            )}
          >
            {t(`steps.${step.id}.description`)}
          </p>
          <div className={mergeClassnames('w-full pt-4', isWelcome ? 'max-md:mt-auto' : 'max-md:mt-6')}>
            <Button fullWidth className="bg-primary-hover" onClick={handleNext}>
              {isLast ? t('start') : t('continue')}
            </Button>
          </div>
        </div>
      </Modal.Panel>
    </Modal>
  );
};

export default GuideTourModal;
