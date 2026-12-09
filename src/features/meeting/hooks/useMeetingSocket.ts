'use client';

import { useCallback, useState } from 'react';

import { useSocket } from '@/libs/hooks/useSocket';

type UseMeetingSocketOptions = {
  remoteParticipantId?: string | number;
};

/**
 * Owns the room's non-chat socket traffic: reactions and the call-ended signal.
 *
 * In-call chat deliberately stays in `ChatInCall`, which owns its own socket
 * handle and message list. Each surface keeping one handle matches how the room
 * has always worked, and `useSocket` refcounts the shared connection.
 */
export function useMeetingSocket({ remoteParticipantId }: UseMeetingSocketOptions) {
  const [isReactionReceived, setIsReactionReceived] = useState(false);
  const [remoteReaction, setRemoteReaction] = useState<string | null>(null);
  const [isRemoteHandRaised, setIsRemoteHandRaised] = useState(false);
  const [isRemoteCallEnded, setIsRemoteCallEnded] = useState(false);

  const { emit } = useSocket({
    namespace: '',
    listeners: {
      'reaction': (payload?: { emoji?: string; handRaised?: boolean }) => {
        if (typeof payload?.handRaised === 'boolean') {
          setIsRemoteHandRaised(payload.handRaised);
          return;
        }
        setRemoteReaction(payload?.emoji ?? '💖');
        setIsReactionReceived(true);
        setTimeout(() => {
          setIsReactionReceived(false);
          setRemoteReaction(null);
        }, 3000);
      },
      'call-ended': () => {
        console.log('[831] socket event "call-ended" RECEIVED (peer or BE auto-end)');
        setIsRemoteCallEnded(true);
      },
    },
  });

  const sendReaction = useCallback((emoji: string) => {
    emit('reaction', { recipientId: remoteParticipantId, emoji });
  }, [emit, remoteParticipantId]);

  const sendHandRaised = useCallback((handRaised: boolean) => {
    emit('reaction', { recipientId: remoteParticipantId, handRaised });
  }, [emit, remoteParticipantId]);

  /** Tells the other side the call is over so they are not left on a dead stage. */
  const notifyCallEnded = useCallback(() => {
    emit('call-ended', { recipientId: remoteParticipantId });
  }, [emit, remoteParticipantId]);

  return {
    isReactionReceived,
    remoteReaction,
    isRemoteHandRaised,
    sendHandRaised,
    isRemoteCallEnded,
    setIsRemoteCallEnded,
    sendReaction,
    notifyCallEnded,
  };
}
