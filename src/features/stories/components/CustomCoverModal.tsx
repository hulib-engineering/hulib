import {
  MinusIcon,
  PaintBrushBroadIcon,
  PlusIcon,
  TextAUnderlineIcon,
  UploadSimple,
} from '@phosphor-icons/react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import { ColorPicker } from './ColorPicker';
import { FontSelect } from './FontSelect';
import { CoverImageCropper } from './CoverImageCropper';

import Button from '@/components/core/button/Button';
import { mergeClassnames } from '@/components/core/private/utils';
import Modal from '@/components/Modal';
import { CustomCoverBuilder } from '@/features/stories/components/CustomCoverBuilder';
import {
  BACKGROUND_COLORS,
  COVER_ILLUSTRATIONS,
  COVER_PREVIEW_ELEMENT_ID,
  MAX_TITLE_FONT_SIZE,
  MIN_TITLE_FONT_SIZE,
  TEXT_COLORS,
  TITLE_FONT_SIZE_STEP,
} from '@/features/stories/constants';
import type { CoverCustomization } from '@/features/stories/types';

export type CustomCoverModalProps = {
  open: boolean;
  title: string;
  authorName: string;
  initialCustomization: CoverCustomization;
  onClose: () => void;
  onDoneClick: (payload: { customization: CoverCustomization }) => void;
};

export const CustomCoverModal = ({
  open,
  title,
  authorName,
  initialCustomization,
  onClose,
  onDoneClick,
}: CustomCoverModalProps) => {
  const t = useTranslations('Common');

  const [customization, setCustomization] = useState<CoverCustomization>(initialCustomization);
  const [selectedIllustrationId, setSelectedIllustrationId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState(false);

  const patchCustomization = useCallback((patch: Partial<CoverCustomization>) => {
    setCustomization(prev => ({ ...prev, ...patch }));
  }, []);

  const handleSelectIllustration = (id: string, src: string) => {
    setSelectedIllustrationId(id);
    patchCustomization({ illustrationSrc: src });
  };

  const savePersonalImage = (src: string) => {
    handleSelectIllustration('uploaded', src);
    setCropSrc(null);
  };

  const isExpanded = selectedIllustrationId !== null;

  useEffect(() => {
    if (open) {
      setCropSrc(null);
      setUploadError(false);
      setCustomization(initialCustomization);
      setSelectedIllustrationId(
        initialCustomization.illustrationSrc
          ? COVER_ILLUSTRATIONS.find(item => item.src === initialCustomization.illustrationSrc)?.id ?? 'uploaded'
          : null,
      );
    }
  }, [open, initialCustomization]);

  const handleCancel = () => {
    setCropSrc(null);
    onClose();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    setUploadError(false);
    if (!file.type.startsWith('image/')) {
      setUploadError(true);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setUploadError(true);
    reader.onload = () => {
      const src = reader.result;
      if (typeof src !== 'string') {
        return;
      }
      const image = new window.Image();
      image.onload = () => setCropSrc(src);
      image.onerror = () => setUploadError(true);
      image.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleDoneClick = () => {
    onDoneClick({ customization });
    onClose();
  };

  const adjustFontSize = (delta: number) => {
    const next = customization.titleFontSize + delta;
    if (next >= MIN_TITLE_FONT_SIZE && next <= MAX_TITLE_FONT_SIZE) {
      patchCustomization({ titleFontSize: next });
    }
  };

  return (
    <Modal open={open} onClose={onClose}>
      <Modal.Backdrop />
      <Modal.Panel className="w-full max-w-[760px] overflow-hidden rounded-[20px] shadow-xl lg:w-auto">
        <div className={mergeClassnames('flex max-h-[90dvh] flex-col overflow-y-auto', cropSrc ? 'bg-[#242526]' : 'gap-4 bg-white p-4 lg:gap-8 lg:p-8')}>
          {cropSrc ? (
            <CoverImageCropper src={cropSrc} onCancel={() => setCropSrc(null)} onSave={savePersonalImage} />
          ) : (
            <>
              <div
                className={mergeClassnames(
                  'flex min-w-0 flex-col gap-4 lg:gap-6',
                  isExpanded && 'lg:flex-row lg:items-start',
                )}
              >
                <div
                  className={mergeClassnames(
                    'w-full shrink-0',
                    isExpanded && 'lg:w-[384px]',
                  )}
                >
                  <div
                    className={mergeClassnames(
                      'flex max-h-[240px] flex-col overflow-hidden rounded-2xl bg-neutral-variant-98 p-3 lg:max-h-[456px] lg:p-5',
                    )}
                  >
                    <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-3">
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="mb-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary-90 px-4 py-2 text-sm text-primary-50">
                        <UploadSimple size={16} />
                        {' '}
                        {t('upload_photo')}
                      </button>
                      {uploadError && <p role="alert" className="mb-2 text-sm text-red-600">{t('cover_crop_error')}</p>}
                      <p className="mb-3 text-sm">{t('cover_library')}</p>
                      <div className="grid grid-cols-3 gap-2 lg:gap-3">
                        {COVER_ILLUSTRATIONS.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectIllustration(item.id, item.src)}
                            className={mergeClassnames(
                              'aspect-square w-full min-w-0 overflow-hidden rounded-lg border transition',
                              selectedIllustrationId === item.id
                                ? 'border-primary-50'
                                : 'border-neutral-80',
                            )}
                          >
                            <Image
                              src={item.src}
                              alt={`Illustration cover ${item.id}`}
                              width={isExpanded ? 131 : 100}
                              height={isExpanded ? 131 : 100}
                              className="size-full rounded-lg object-cover"
                              unoptimized
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div
                    className="flex w-full min-w-0 shrink-0 flex-col items-center gap-4 rounded-2xl bg-neutral-variant-98 p-3 lg:w-auto lg:gap-5 lg:p-5"
                  >
                    <div className="flex w-full items-center gap-4">
                      <FontSelect
                        value={customization.titleFontFamily}
                        onChange={fontFamily => patchCustomization({ titleFontFamily: fontFamily })}
                        ariaLabel={t('cover_font')}
                      />
                      <div className="flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-3">
                        <button
                          type="button"
                          aria-label={t('decrease_font_size')}
                          onClick={() => adjustFontSize(-TITLE_FONT_SIZE_STEP)}
                          className="flex size-5 items-center justify-center text-primary-10"
                        >
                          <MinusIcon size={20} weight="bold" />
                        </button>
                        <span className="min-w-6 text-center text-base font-medium leading-5 text-primary-10">
                          {customization.titleFontSize}
                        </span>
                        <button
                          type="button"
                          aria-label={t('increase_font_size')}
                          onClick={() => adjustFontSize(TITLE_FONT_SIZE_STEP)}
                          className="flex size-5 items-center justify-center text-primary-10"
                        >
                          <PlusIcon size={20} weight="bold" />
                        </button>
                      </div>
                    </div>

                    <ColorPicker
                      icon={TextAUnderlineIcon}
                      colors={TEXT_COLORS}
                      value={customization.titleColor}
                      ariaLabel={t('cover_text_color')}
                      onChange={color => patchCustomization({
                        titleColor: color,
                        authorColor: color,
                      })}
                    />

                    <div className="flex justify-center overflow-visible">
                      <CustomCoverBuilder
                        previewId={COVER_PREVIEW_ELEMENT_ID}
                        storyTitle={title.trim() || t('placeholder_title')}
                        authorName={authorName}
                        customization={customization}
                        active
                      />
                    </div>

                    <ColorPicker
                      icon={PaintBrushBroadIcon}
                      colors={BACKGROUND_COLORS}
                      value={customization.backgroundColor}
                      ariaLabel={t('cover_background_color')}
                      onChange={color => patchCustomization({ backgroundColor: color })}
                    />
                  </div>
                )}
              </div>

              <div
                className={mergeClassnames(
                  'flex w-full shrink-0 justify-between gap-3 lg:gap-8',
                  isExpanded && 'lg:w-2/3 lg:justify-center lg:self-center',
                )}
              >
                <Button variant="outline" size="lg" fullWidth onClick={handleCancel}>
                  {t('cancel')}
                </Button>
                <Button
                  size="lg"
                  fullWidth
                  onClick={handleDoneClick}
                  disabled={!isExpanded}
                >
                  {t('done')}
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal.Panel>
    </Modal>
  );
};
