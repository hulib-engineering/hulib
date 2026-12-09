'use client';

import type { ICameraVideoTrack, IRemoteAudioTrack, IRemoteVideoTrack } from 'agora-rtc-sdk-ng';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import type { MeetingParticipant } from '../types';
import { useMeetingSession } from '../hooks/useMeetingSession';
import { useMeetingDevices } from '../hooks/useMeetingDevices';
import { useMeetingRecording } from '../hooks/useMeetingRecording';
import { useMeetingSocket } from '../hooks/useMeetingSocket';
import { useScreenShare } from '../hooks/useScreenShare';
import { resolveLayoutMode } from '../utils/layout';
import { ControlBar } from './ControlBar';
import { MeetingCountdown } from './MeetingCountdown';
import { DeviceStatusBanner } from './DeviceStatusBanner';
import { EndCallConfirmModal } from './EndCallConfirmModal';
import { ParticipantTile } from './ParticipantTile';
import { ReconnectingOverlay } from './ReconnectingOverlay';
import { RecordingBadge } from './RecordingBadge';
import { RecordingConsentModal } from './RecordingConsentModal';
import { ScreenSharePicker } from './ScreenSharePicker';
import { SessionEndedOverlay } from './SessionEndedOverlay';
import ChatInCall from '@/layouts/reading/ChatInCall';
import { mergeClassnames } from '@/components/core/private/utils';
import { pushError, pushSuccess } from '@/components/CustomToastifyContainer';

/** Brief pause so the "Session ended" overlay is visible before navigation. */
const SESSION_ENDED_OVERLAY_MS = 1500;

/**
 * Feature flag: hides the recording-consent prompt without deleting the
 * recording implementation behind it. Flip back to `true` to re-enable.
 */
const SHOW_RECORDING_PROMPT = false;

export type MeetingShellProps = {
  channel: string;
  token: string;
  sessionId?: string;
  /** ISO timestamp from the API — source of truth for auto-end (not FE clock alone). */
  endedAt?: string;
  storyTitle: string;
  localUser: {
    id: string;
    name?: string;
    avatarUrl?: string;
  };
  remoteParticipant: {
    id?: string;
    name?: string;
    avatarUrl?: string;
  };
  /** True when the viewer is the Liber (the reader), who alone is prompted to record. */
  isViewerLiber: boolean;
  onEndCall: () => void;
};

/**
 * The 1:1 meeting room.
 *
 * Layout note: the remote participant occupies the large stage and the local user
 * is the picture-in-picture tile. This is the reverse of the previous arrangement,
 * where the local user filled the main stage.
 */
export function MeetingShell({
  channel,
  token,
  sessionId,
  endedAt,
  storyTitle,
  localUser,
  remoteParticipant,
  isViewerLiber,
  onEndCall,
}: MeetingShellProps) {
  const t = useTranslations('Reading.AgoraMeeting');

  const localVideoRef = useRef<HTMLDivElement>(null);
  const remoteVideoRef = useRef<HTMLDivElement>(null);
  const localVideoTrackRef = useRef<ICameraVideoTrack | null>(null);
  const remoteVideoTrackRef = useRef<IRemoteVideoTrack | null>(null);
  /** Prevents manual / timeout / peer-end from racing into a double teardown. */
  const endInFlightRef = useRef(false);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isEndCallOpen, setIsEndCallOpen] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [isLocalReactionShown, setIsLocalReactionShown] = useState(false);
  const [localReaction, setLocalReaction] = useState<string | null>(null);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [sessionEndedReason, setSessionEndedReason] = useState<
    'timeout' | 'peer' | 'manual' | null
  >(null);

  const handleLocalVideoTrack = useCallback((track: ICameraVideoTrack) => {
    localVideoTrackRef.current = track;
    if (localVideoRef.current) {
      track.play(localVideoRef.current);
    }
  }, []);

  const handleRemoteVideoTrack = useCallback((track: IRemoteVideoTrack) => {
    remoteVideoTrackRef.current = track;
    if (remoteVideoRef.current) {
      track.play(remoteVideoRef.current);
    }
  }, []);

  const handleRemoteAudioTrack = useCallback((track: IRemoteAudioTrack) => {
    // Remote audio has no container — it plays into the page directly.
    track.play();
  }, []);

  const session = useMeetingSession({
    channel,
    token,
    sessionId,
    onLocalVideoTrack: handleLocalVideoTrack,
    onRemoteVideoTrack: handleRemoteVideoTrack,
    onRemoteAudioTrack: handleRemoteAudioTrack,
  });

  const devices = useMeetingDevices({
    micTrack: session.micTrack,
    cameraTrack: session.cameraTrack,
    isReady: session.isJoined,
    isMicOn: session.isMicOn,
    isCameraOn: session.isCameraOn,
    onMicChange: session.setIsMicOn,
    onCameraChange: session.setIsCameraOn,
    onError: () => pushError(t('generic_error')),
  });

  const recording = useMeetingRecording({
    channel,
    isPromptedUser: isViewerLiber,
    hasParticipantJoined: session.hasParticipantJoined,
  });

  const meetingSocket = useMeetingSocket({
    remoteParticipantId: remoteParticipant.id,
  });

  /** Unpublishes the camera before sharing; returns the track so it can be released. */
  const suspendCamera = useCallback(async () => {
    const track = session.cameraTrack;
    if (!track) {
      return null;
    }
    try {
      await session.client?.unpublish([track]);
    } catch {
      // The track may already be gone if the peer left mid-teardown.
    }
    return track;
  }, [session.cameraTrack, session.client]);

  /** Recreates the camera after a share ends and re-publishes it. */
  const restoreCamera = useCallback(async () => {
    // The suspended track was only stopped, never closed, so it still holds the
    // camera device. Close it first or `createCameraVideoTrack` throws
    // NOT_READABLE ("Could not start video source").
    const previous = session.cameraTrack;
    if (previous) {
      try {
        previous.close();
      } catch {
        // Already closed.
      }
      session.setCameraTrack(null);
    }

    const { default: AgoraRTC } = await import('agora-rtc-sdk-ng');
    let camera: ICameraVideoTrack;
    try {
      camera = await AgoraRTC.createCameraVideoTrack();
    } catch {
      // Camera busy or permission lost — the toggle must not claim it is on.
      session.setIsCameraOn(false);
      return null;
    }

    // The camera was torn down for the share, so the toggle has to reflect that
    // it is off until the user turns it back on. Leaving the previous flag would
    // claim the camera is live while nothing is published.
    session.setIsCameraOn(false);
    session.setCameraTrack(camera);
    localVideoTrackRef.current = camera;

    if (localVideoRef.current) {
      camera.play(localVideoRef.current);
    }

    try {
      await session.publishTrack(camera);
    } catch {
      // The channel may have dropped mid-share; the track is still live locally.
    }

    return camera;
  }, [session]);

  const screenShare = useScreenShare({
    publishTrack: session.publishTrack,
    unpublishTrack: session.unpublishTrack,
    suspendCamera,
    restoreCamera,
    onError: () => pushError(t('share_failed')),
  });

  const layoutMode = resolveLayoutMode(screenShare.isSharing);

  // Spotlight and rail mount the same tracks into different DOM containers, so
  // a track has to be re-attached after the swap or its tile goes black.
  useEffect(() => {
    const localTrack = localVideoTrackRef.current;
    if (localTrack && localVideoRef.current) {
      localTrack.play(localVideoRef.current);
    }

    const remoteTrack = remoteVideoTrackRef.current;
    if (remoteTrack && remoteVideoRef.current) {
      remoteTrack.play(remoteVideoRef.current);
    }
  }, [layoutMode]);

  const localParticipant: MeetingParticipant = useMemo(() => ({
    id: localUser.id,
    name: localUser.name,
    avatarUrl: localUser.avatarUrl,
    role: isViewerLiber ? 'liber' : 'huber',
    isLocal: true,
    isMicOn: session.isMicOn,
    isCameraOn: session.isCameraOn,
  }), [localUser, isViewerLiber, session.isMicOn, session.isCameraOn]);

  const remoteTileParticipant: MeetingParticipant = useMemo(() => ({
    id: remoteParticipant.id ?? '',
    name: remoteParticipant.name,
    avatarUrl: remoteParticipant.avatarUrl,
    role: isViewerLiber ? 'huber' : 'liber',
    isLocal: false,
    isMicOn: session.remoteMicOn,
    isCameraOn: session.remoteCameraOn,
  }), [remoteParticipant, isViewerLiber, session.remoteMicOn, session.remoteCameraOn]);

  /** `ChatInCall` addresses peers by numeric id; a missing id still has to be a number. */
  const chatParticipantId = useMemo(
    () => Number(remoteParticipant.id ?? 0),
    [remoteParticipant.id],
  );

  const handleReact = useCallback((emoji: string) => {
    meetingSocket.sendReaction(emoji);
    setLocalReaction(emoji);
    setIsLocalReactionShown(true);
    setTimeout(() => {
      setIsLocalReactionShown(false);
      setLocalReaction(null);
    }, 3000);
  }, [meetingSocket]);

  const handleToggleHand = useCallback(() => {
    const next = !isHandRaised;
    setIsHandRaised(next);
    meetingSocket.sendHandRaised(next);
  }, [isHandRaised, meetingSocket]);

  // Hook return objects are new each render — keep latest helpers in a ref so the
  // timeout/peer effects do not reset every paint.
  const teardownDepsRef = useRef({
    screenShare,
    recording,
    meetingSocket,
    leave: session.leave,
    onEndCall,
  });
  teardownDepsRef.current = {
    screenShare,
    recording,
    meetingSocket,
    leave: session.leave,
    onEndCall,
  };

  /**
   * Shared teardown for manual end, timeout, and peer `call-ended`.
   * Always leaves Agora explicitly — do not rely on unmount alone.
   *
   * Each step is isolated in its own try/catch so one failure (e.g.
   * NOT_READABLE from a camera restore during screen share) cannot abort the
   * rest: the peer must always be notified, Agora must always be left, and
   * `finish()` must always run.
   */
  const teardownAndEnd = useCallback(async (
    reason: 'timeout' | 'peer' | 'manual',
  ) => {
    if (endInFlightRef.current) {
      return;
    }
    endInFlightRef.current = true;
    console.log('[831] teardownAndEnd START', { reason });
    setSessionEndedReason(reason);
    setIsEnding(true);
    setIsEndCallOpen(false);

    const {
      screenShare: share,
      recording: rec,
      meetingSocket: sock,
      leave,
      onEndCall: finish,
    } = teardownDepsRef.current;

    // Notify the peer first: even if a later step throws, the other side must
    // not be stranded waiting for a call-ended that never arrives.
    if (reason !== 'peer') {
      try {
        sock.notifyCallEnded();
        console.log('[831] step 1/5 notify peer (socket "call-ended") ok');
      } catch (err) {
        // Socket emit is best-effort; the backend also emits on POST /end.
        console.warn('[831] step 1/5 notify peer FAILED (continuing)', err);
      }
    }

    try {
      // Stop sharing without restoring the camera — the session is ending and
      // `leave()` closes every remaining local track. Restoring here is what
      // used to throw NOT_READABLE and freeze the whole teardown.
      if (share.isSharing) {
        console.log('[831] step 2/5 screen share teardown…');
        try {
          await share.teardown();
          console.log('[831] step 2/5 screen share teardown ok');
        } catch (err) {
          console.warn('[831] step 2/5 screen share teardown FAILED (continuing)', err);
        }
      }

      try {
        const stoppedRecording = await rec.stop();
        console.log('[831] step 3/5 recording stop', stoppedRecording ? 'ok' : 'no recording running');
      } catch (err) {
        console.warn('[831] step 3/5 recording stop FAILED (continuing)', err);
      }

      try {
        await leave();
        console.log('[831] step 4/5 agora leave ok');
      } catch (err) {
        console.warn('[831] step 4/5 agora leave FAILED (continuing)', err);
      }

      console.log('[831] overlay shown — holding 1.5s before finish()');
      await new Promise<void>((resolve) => {
        setTimeout(resolve, SESSION_ENDED_OVERLAY_MS);
      });

      console.log('[831] step 5/5 finish() → POST /end + navigate');
      finish();
    } finally {
      setIsEnding(false);
    }
  }, []);

  const handleEndCall = useCallback(() => {
    console.log('[831] manual end clicked → teardownAndEnd("manual")');
    void teardownAndEnd('manual');
  }, [teardownAndEnd]);

  // Auto-end at/after API endedAt (backend is source of truth for the instant).
  // An interval (not a one-shot timeout) re-checks every second so a throttled
  // or missed timer cannot leave the call running past the booked end; the
  // immediate tick also covers mounts that happen after endedAt has passed.
  //
  // [831] every line is tagged so the console (filter: `831`) shows whether the
  // timer armed, stayed alive, and fired.
  useEffect(() => {
    if (!endedAt) {
      console.warn('[831] auto-end NOT armed: endedAt prop is missing/empty', { sessionId });
      return undefined;
    }

    const endMs = new Date(endedAt).getTime();
    if (Number.isNaN(endMs)) {
      console.warn('[831] auto-end NOT armed: endedAt is unparseable', { endedAt, sessionId });
      return undefined;
    }

    const remainingMs = endMs - Date.now();
    console.log('[831] auto-end ARMED', {
      endedAt,
      now: new Date().toISOString(),
      remainingMs,
      remainingSec: Math.round(remainingMs / 1000),
      sessionId,
    });
    if (remainingMs > 60 * 60 * 1000) {
      console.warn('[831] deadline is >1h away — check for a timezone skew between BE and FE');
    }

    let elapsedSeconds = 0;
    const tick = () => {
      if (endInFlightRef.current) {
        return;
      }
      const msLeft = endMs - Date.now();
      if (msLeft <= 0) {
        console.log('[831] DEADLINE reached → teardownAndEnd("timeout")');
        void teardownAndEnd('timeout');
        return;
      }
      elapsedSeconds += 1;
      if (elapsedSeconds % 15 === 0) {
        console.log(`[831] timer alive — ${Math.round(msLeft / 1000)}s to deadline`);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);

    return () => {
      console.log('[831] auto-end effect cleaned up (endedAt changed or component unmounted)');
      window.clearInterval(timer);
    };
  }, [endedAt, teardownAndEnd, sessionId]);

  // Peer hung up (or BE emitted call-ended after /end) — leave and finish locally.
  useEffect(() => {
    if (!meetingSocket.isRemoteCallEnded) {
      return;
    }
    console.log('[831] socket "call-ended" received from peer → teardownAndEnd("peer")');
    void teardownAndEnd('peer');
  }, [meetingSocket.isRemoteCallEnded, teardownAndEnd]);

  // Toast exactly once when the connection comes back after a loss.
  const wasConnectedRef = useRef(false);
  useEffect(() => {
    if (session.connectionState === 'connected') {
      if (wasConnectedRef.current) {
        pushSuccess(t('connection_restored'));
      }
      wasConnectedRef.current = true;
    }
  }, [session.connectionState, t]);

  useEffect(() => {
    if (session.error) {
      pushError(t('join_failed'));
    }
  }, [session.error, t]);

  // Announce arrivals and departures once each.
  const wasJoinedRef = useRef(false);
  useEffect(() => {
    if (session.hasParticipantJoined && !wasJoinedRef.current) {
      wasJoinedRef.current = true;
      pushSuccess(t('participant_joined'));
    } else if (!session.hasParticipantJoined && wasJoinedRef.current) {
      wasJoinedRef.current = false;
      pushSuccess(t('participant_left'));
    }
  }, [session.hasParticipantJoined, t]);

  const renderStage = () => {
    if (screenShare.isSharing) {
      return (
        <div className="relative flex size-full items-center justify-center rounded-3xl bg-black">
          <p className="text-sm text-neutral-70">{t('screen_label')}</p>
          {sessionEndedReason && (
            <SessionEndedOverlay reason={sessionEndedReason} />
          )}
        </div>
      );
    }

    return (
      <div className="relative size-full rounded-3xl">
        <ParticipantTile
          videoRef={remoteVideoRef}
          participant={remoteTileParticipant}
          isWaiting={!session.hasParticipantJoined}
        />
        {(meetingSocket.remoteReaction || meetingSocket.isRemoteHandRaised) && (
          <div className="absolute bottom-4 left-4 z-20 flex gap-2 rounded-full bg-black/60 p-2 text-3xl" aria-live="polite">
            {meetingSocket.isRemoteHandRaised && <span title={t('raise_hand')}>✋</span>}
            {meetingSocket.remoteReaction && <span>{meetingSocket.remoteReaction}</span>}
          </div>
        )}
        <ReconnectingOverlay connectionState={session.connectionState} />
        {sessionEndedReason && (
          <SessionEndedOverlay reason={sessionEndedReason} />
        )}
      </div>
    );
  };

  const renderLocalTile = (isCompact: boolean) => (
    <ParticipantTile
      videoRef={localVideoRef}
      participant={localParticipant}
      isReactionShown={false}
      isCompact={isCompact}
    />
  );

  return (
    <div
      className={mergeClassnames(
        // `size-full` is load-bearing: without an explicit width the shell
        // shrink-to-fits to its content, collapsing the room into a narrow
        // phone-shaped card on wide desktop viewports.
        'fixed inset-0 z-[100] flex h-[100dvh] w-full items-stretch justify-center gap-4 overflow-hidden bg-[#151617] p-2 text-white sm:p-4',
      )}
    >
      <div
        className={mergeClassnames(
          // `min-w-0` lets the card shrink so the rail can sit flush against the
          // right edge instead of pushing into a reserved gutter.
          'flex size-full min-w-0 flex-col gap-2 sm:gap-3',
        )}
      >
        {/* Header: recording pill, topic, chat toggle. */}
        <div className="relative flex items-center justify-between">
          <div className="flex-1" />

          <div className="flex min-w-0 items-center gap-4 text-center text-sm leading-6 text-white sm:text-base">
            {recording.isRecording && recording.startedAt !== null && (
              <RecordingBadge startedAt={recording.startedAt} />
            )}
            <h5 className="truncate font-medium">
              {`${t('meeting_topic')}: ${storyTitle}`}
            </h5>
          </div>

          <div className="flex-1" />
        </div>

        {!sessionEndedReason && <MeetingCountdown endedAt={endedAt} />}

        {/* Spotlight stage, or the shared screen in rail mode. */}
        <div className="relative min-h-0 flex-1">
          {renderStage()}

          <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2">
            <DeviceStatusBanner
              micPermission={devices.micPermission}
              cameraPermission={devices.cameraPermission}
            />
          </div>

          {/* Local user is picture-in-picture over the stage when not sharing. */}
          {!screenShare.isSharing && (
            <div
              className={mergeClassnames(
                'absolute bottom-3 right-3 h-[min(28%,180px)] w-[min(32%,135px)] overflow-hidden rounded-2xl border border-white/30 shadow-lg',
                'sm:bottom-4 sm:right-4 sm:w-[200px] xl:w-[240px]',
              )}
            >
              {renderLocalTile(false)}
              {(isHandRaised || localReaction) && (
                <div className="absolute bottom-2 right-2 z-20 rounded-full bg-black/60 px-2 text-xl" aria-live="polite">
                  {isHandRaised && '✋'}
                  {localReaction}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <ControlBar
            isMicOn={session.isMicOn}
            isCameraOn={session.isCameraOn}
            isSharingScreen={screenShare.isSharing}
            isReady={session.isJoined}
            isReactionPlaying={isLocalReactionShown}
            onToggleMic={devices.toggleMic}
            onToggleCamera={devices.toggleCamera}
            onEndCall={() => setIsEndCallOpen(true)}
            onShareScreen={screenShare.isSharing ? screenShare.stop : screenShare.openPicker}
            onReact={handleReact}
            onToggleHand={handleToggleHand}
            isHandRaised={isHandRaised}
            onToggleChat={() => setIsChatOpen(open => !open)}
            isChatOpen={isChatOpen}
            unreadCount={unreadCount}
            onSwitchCamera={devices.switchCamera}
            canSwitchCamera={devices.canSwitchCamera && !screenShare.isSharing}
            isSwitchingCamera={devices.isSwitchingCamera}
          >
            {screenShare.isPickerOpen && (
              <ScreenSharePicker
                sources={screenShare.sources}
                includeAudio={screenShare.includeAudio}
                onIncludeAudioChange={screenShare.setIncludeAudio}
                onSelect={(source) => {
                  screenShare.closePicker();
                  void screenShare.start(source);
                }}
                onClose={screenShare.closePicker}
              />
            )}
          </ControlBar>
        </div>
      </div>

      {/* Rail: both participants stack outside the card while a screen is shared. */}
      {layoutMode === 'rail' && (
        <div className="hidden shrink-0 flex-col gap-4 xl:flex">
          <div className="h-[181px] w-[248px] overflow-hidden rounded-3xl">
            {renderLocalTile(true)}
          </div>
          <div className="h-[181px] w-[248px] overflow-hidden rounded-3xl">
            <ParticipantTile
              videoRef={remoteVideoRef}
              participant={remoteTileParticipant}
              isCompact
            />
          </div>
        </div>
      )}

      {/* Docked chat: a flex sibling that the card shrinks to make room for. */}
      <div className={mergeClassnames('absolute inset-x-2 bottom-20 top-14 z-40 min-h-0 md:static md:w-[min(360px,38vw)] md:shrink-0', !isChatOpen && 'hidden')}>
        <ChatInCall
          participantId={chatParticipantId}
          participantAvatarUrl={remoteParticipant.avatarUrl}
          participantName={remoteParticipant.name}
          isShow={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          onUnreadCountChange={setUnreadCount}
        />
      </div>

      {SHOW_RECORDING_PROMPT && (
        <RecordingConsentModal
          open={recording.isConsentOpen}
          isStarting={false}
          onAccept={() => void recording.start()}
          onDecline={recording.decline}
        />
      )}

      <EndCallConfirmModal
        open={isEndCallOpen}
        isEnding={isEnding}
        onConfirm={() => void handleEndCall()}
        onCancel={() => setIsEndCallOpen(false)}
      />
    </div>
  );
}
