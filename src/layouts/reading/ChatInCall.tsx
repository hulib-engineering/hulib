'use client';

import * as React from 'react';
import { X } from '@phosphor-icons/react';

import { Transition } from '@headlessui/react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { StickerImage } from '@/components/messages/StickerImage';
import { MessengerInput } from '@/components/messages/MessengerInput';
import { useSocket } from '@/libs/hooks/useSocket';
import { ChatTypeMap } from '@/libs/services/modules/chat';
import type { TransformedMessage } from '@/libs/services/modules/chat/getConversationByUserId';
import { mergeClassnames } from '@/components/core/private/utils';
import { MessageItem } from '@/layouts/webapp/Messages/ChatDetail';
import { useAppSelector } from '@/libs/hooks';

type IChatInCallProps = {
  isShow: boolean;
  participantId: number;
  participantAvatarUrl?: string;
  participantName?: string;
  onClose: () => void;
  onUnreadCountChange: (count: number) => void;
};

export default function ChatInCall({ isShow, participantId, participantAvatarUrl, participantName, onClose, onUnreadCountChange }: IChatInCallProps) {
  const t = useTranslations('Reading.AgoraMeeting');

  const userInfo = useAppSelector(state => state.auth.userInfo);

  const [messages, setMessages] = useState<(Omit<TransformedMessage, 'id'>)[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isShow) {
      // Mark all received messages as read
      setMessages(prev => prev.some(msg => msg.direction === 'received' && !msg.isRead)
        ? prev.map(msg => msg.direction === 'received' ? { ...msg, isRead: true } : msg)
        : prev);
      onUnreadCountChange(0);
      messagesEndRef.current?.scrollIntoView({ block: 'end' });
    } else {
      // Count only unread received messages
      const count = messages.filter(
        msg => msg.direction === 'received' && !msg.isRead,
      ).length;
      onUnreadCountChange(count);
    }
  }, [isShow, messages, onUnreadCountChange]);

  const { emit } = useSocket({
    namespace: '',
    listeners: {
      'chat-in-call:receive': (payload: Omit<TransformedMessage, 'id'> & { content: string; timestamp: string }) => {
        if (String(payload.from) !== String(participantId)) {
          return;
        }
        setMessages(prev => [...prev, {
          ...payload,
          msg: payload.content,
          direction: 'received',
          time: payload.timestamp,
          isRead: isShow,
        }]);
      },
    },
  });

  const handleSendMessage = (message: string, messageType?: 'txt' | 'img') => {
    setMessages(prev => [...prev, {
      to: participantId,
      from: Number(userInfo.id),
      msg: message,
      chatType: messageType || 'txt',
      direction: 'sent',
      time: new Date().toISOString(),
      isRead: false,
    }]);
    emit('chat-in-call:send', {
      recipientId: participantId,
      message,
      chatType: { id: ChatTypeMap[messageType || 'txt'] },
    });
  };

  return (
    <Transition
      show={isShow}
      as={Fragment}
      enter="transition ease-out duration-300"
      enterFrom="opacity-0 translate-y-4 scale-95"
      enterTo="opacity-100 translate-y-0 scale-100"
      leave="transition ease-in duration-200"
      leaveFrom="opacity-100 translate-y-0 scale-100"
      leaveTo="opacity-0 translate-y-4 scale-95"
    >
      <div className="flex size-full min-h-0 flex-col overflow-hidden rounded-2xl bg-[#202124] shadow-xl">
        <div className="flex shrink-0 items-center justify-between p-4 text-white">
          <h6 className="text-base font-medium">{t('chat')}</h6>
          <button type="button" onClick={onClose} aria-label={t('close_chat')} className="rounded-full p-1 hover:bg-white/10"><X size={22} /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-neutral-98 p-3">
          {messages.map((each) => {
            if (each.chatType === 'img') {
              return (
                <div
                  key={each.time}
                  className={mergeClassnames(
                    'flex',
                    each.direction === 'sent' ? 'justify-end' : 'justify-start',
                  )}
                >
                  <StickerImage src={each.stickerUrl} alt={`Sticker ${each.msg}`} />
                </div>
              );
            }

            return (
              <MessageItem
                key={each.time}
                type={each.direction}
                participantAvatarUrl={participantAvatarUrl}
                participantName={participantName}
                markedAsRead={each.direction === 'sent' && each.isRead}
              >
                {each.msg}
              </MessageItem>
            );
          })}

          <div ref={messagesEndRef} />
        </div>
        <MessengerInput onSend={handleSendMessage} />
      </div>
    </Transition>
  );
}
