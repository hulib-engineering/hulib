'use client';

import {
  ArrowUp,
  CameraRotate,
  ChatCircleText,
  Hand,
  Microphone,
  MicrophoneSlash,
  Phone,
  Smiley,
  VideoCamera,
  VideoCameraSlash,
} from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import IconButton from '@/components/core/iconButton/IconButton';
import { mergeClassnames } from '@/components/core/private/utils';

export type ControlBarProps = {
  isMicOn: boolean;
  isCameraOn: boolean;
  isSharingScreen: boolean;
  /** False until local tracks exist; the buttons render dimmed until then. */
  isReady: boolean;
  /** Prevents a second reaction while the first is still playing. */
  isReactionPlaying?: boolean;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onEndCall: () => void;
  onShareScreen: () => void;
  onReact: (emoji: string) => void;
  onToggleHand?: () => void;
  isHandRaised?: boolean;
  onToggleChat?: () => void;
  isChatOpen?: boolean;
  unreadCount?: number;
  onSwitchCamera?: () => void;
  canSwitchCamera?: boolean;
  isSwitchingCamera?: boolean;
  /** Rendered inside the strip, used to host the screen share picker popover. */
  children?: React.ReactNode;
};

/**
 * The in-call control strip.
 *
 * The button group is centred with `mx-auto` rather than by padding it out with
 * invisible spacer buttons, which is what the previous implementation did — that
 * approach broke the moment a fifth item was added and left the reaction button
 * unbalanced against the group.
 */
export function ControlBar({
  isMicOn,
  isCameraOn,
  isSharingScreen,
  isReady,
  isReactionPlaying = false,
  onToggleMic,
  onToggleCamera,
  onEndCall,
  onShareScreen,
  onReact,
  onToggleHand,
  isHandRaised = false,
  onToggleChat,
  isChatOpen = false,
  unreadCount = 0,
  onSwitchCamera,
  canSwitchCamera = false,
  isSwitchingCamera = false,
  children,
}: ControlBarProps) {
  const t = useTranslations('Reading.AgoraMeeting');
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const reactionsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reactionsOpen) {
      return undefined;
    }
    const close = (event: PointerEvent) => {
      if (!reactionsRef.current?.contains(event.target as Node)) {
        setReactionsOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [reactionsOpen]);

  return (
    <div className="relative mx-auto flex w-fit max-w-full items-center justify-center rounded-full bg-[#292a2d] px-2 py-3 shadow-lg sm:px-5">
      <div className="flex flex-1 justify-center">
        <div className="flex items-center gap-1 sm:gap-3 [&_button]:!size-8 sm:[&_button]:!size-11">
          <IconButton
            size="lg"
            aria-label={t('toggle_camera')}
            className={mergeClassnames('!size-10 !border-0 !text-white sm:!size-11', isCameraOn ? '!bg-[#3c4043]' : '!bg-[#d93025]', isReady ? 'opacity-100' : 'opacity-50')}
            onClick={onToggleCamera}
          >
            {isCameraOn ? <VideoCamera /> : <VideoCameraSlash />}
          </IconButton>

          {canSwitchCamera && (
            <IconButton
              size="lg"
              aria-label={t('switch_camera')}
              title={t('switch_camera')}
              disabled={isSwitchingCamera}
              className="!size-10 !border-0 !bg-[#3c4043] !text-white sm:!size-11"
              onClick={onSwitchCamera}
            >
              <CameraRotate size={22} />
            </IconButton>
          )}

          <IconButton
            size="lg"
            aria-label={t('toggle_mic')}
            className={mergeClassnames('!size-10 !border-0 !text-white sm:!size-11', isMicOn ? '!bg-[#3c4043]' : '!bg-[#d93025]', isReady ? 'opacity-100' : 'opacity-50')}
            onClick={onToggleMic}
          >
            {isMicOn ? <Microphone /> : <MicrophoneSlash />}
          </IconButton>

          <IconButton
            size="lg"
            aria-label={t('end_call')}
            className={mergeClassnames(
              '!size-10 !border-0 !bg-red-50 !text-white sm:!size-11',
              isReady ? 'opacity-100' : 'opacity-50',
            )}
            onClick={onEndCall}
          >
            <Phone size={22} weight="fill" className="rotate-[135deg]" />
          </IconButton>

          <IconButton
            variant="outline"
            size="lg"
            aria-label={isSharingScreen ? t('stop_sharing') : t('share_screen')}
            className={mergeClassnames(
              '!size-10 !border-0 !bg-[#16a34a] p-1.5 !text-white sm:!size-11',
              isSharingScreen && 'ring-2 ring-[#86efac]',
              isReady ? 'opacity-100' : 'opacity-50',
            )}
            onClick={onShareScreen}
          >
            <ArrowUp size={27} weight="bold" />
          </IconButton>
        </div>
      </div>

      {children}

      <div className="relative ml-1 sm:ml-3" ref={reactionsRef}>
        {reactionsOpen && (
          <div className="absolute bottom-full right-0 z-30 mb-3 flex w-max max-w-[calc(100vw-24px)] flex-wrap justify-center gap-1 rounded-2xl bg-[#303134] p-2 shadow-lg" role="group" aria-label={t('send_reaction')}>
            {['💖', '👍', '🎉', '👏', '😂', '😮', '😢', '🤔', '👎'].map(emoji => (
              <button
                type="button"
                key={emoji}
                aria-label={emoji}
                className="rounded-full p-1 text-xl hover:bg-white/20"
                onClick={() => {
                  onReact(emoji);
                  setReactionsOpen(false);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
        <IconButton
          variant="outline"
          size="lg"
          disabled={isReactionPlaying}
          aria-label={t('send_reaction')}
          aria-expanded={reactionsOpen}
          className="!size-9 !border-0 !bg-[#3c4043] !text-white sm:!size-11"
          onClick={() => setReactionsOpen(open => !open)}
        >
          <Smiley size={22} />
        </IconButton>
      </div>
      <IconButton
        variant="outline"
        size="lg"
        aria-label={isHandRaised ? t('lower_hand') : t('raise_hand')}
        aria-pressed={isHandRaised}
        className={mergeClassnames('ml-1 !size-9 !border-0 !text-white sm:ml-3 sm:!size-11', isHandRaised ? '!bg-[#3b70e9]' : '!bg-[#3c4043]')}
        onClick={onToggleHand}
      >
        <Hand size={22} />
      </IconButton>
      {onToggleChat && (
        <span className="relative ml-1 sm:ml-3">
          <IconButton
            variant="outline"
            size="lg"
            aria-label={isChatOpen ? t('close_chat') : t('open_chat')}
            aria-expanded={isChatOpen}
            className={mergeClassnames('!size-9 !border-0 !text-white sm:!size-11', isChatOpen ? '!bg-[#3b70e9]' : '!bg-[#3c4043]')}
            onClick={onToggleChat}
          >
            <ChatCircleText size={22} />
          </IconButton>
          {unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </span>
      )}
    </div>
  );
}
