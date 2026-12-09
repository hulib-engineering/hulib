import type { Meta, StoryObj } from '@storybook/react';
import { NextIntlClientProvider } from 'next-intl';
import { useRef, useState } from 'react';

import { ControlBar } from './ControlBar';
import { MeetingCountdown } from './MeetingCountdown';
import { ParticipantTile } from './ParticipantTile';
import messages from '@/locales/vi.json';

function MeetingPreview() {
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [reaction, setReaction] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [chatMessages, setChatMessages] = useState<{ id: number; text: string }[]>([]);
  const nextMessageId = useRef(0);
  const [endedAt] = useState(() => new Date(Date.now() + 5 * 60 * 1000).toISOString());
  return (
    <NextIntlClientProvider locale="vi" messages={messages}>
      <main className="fixed inset-0 flex h-dvh gap-4 bg-[#151617] p-2 text-white sm:p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
          <header className="text-center text-sm">Xem trước giao diện meeting</header>
          <MeetingCountdown endedAt={endedAt} />
          <div className="relative min-h-0 flex-1">
            <ParticipantTile participant={{ id: '2', name: 'Người tham gia', role: 'huber', isLocal: false, isMicOn: false, isCameraOn: false }} isWaiting />
            <div className="absolute bottom-3 right-3 h-[min(28%,180px)] w-[min(32%,135px)] overflow-hidden rounded-2xl border border-white/30 shadow-lg sm:bottom-4 sm:right-4 sm:w-[200px] xl:w-[240px]">
              <ParticipantTile participant={{ id: '1', name: 'Bạn', role: 'liber', isLocal: true, isMicOn: mic, isCameraOn: camera }} />
              {(handRaised || reaction) && (
                <div className="absolute bottom-2 right-2 z-20 rounded-full bg-black/60 px-2 text-xl">
                  {handRaised && '✋'}
                  {reaction}
                </div>
              )}
            </div>
          </div>
          <ControlBar
            isMicOn={mic}
            isCameraOn={camera}
            isSharingScreen={false}
            isReady
            onToggleMic={() => setMic(!mic)}
            onToggleCamera={() => setCamera(!camera)}
            onEndCall={() => {}}
            onShareScreen={() => {}}
            isHandRaised={handRaised}
            isChatOpen={chatOpen}
            onToggleChat={() => setChatOpen(!chatOpen)}
            onToggleHand={() => setHandRaised(!handRaised)}
            onReact={(emoji) => {
              setReaction(emoji);
              setTimeout(() => setReaction(''), 3000);
            }}
          />
        </div>
        {chatOpen && (
          <aside className="absolute inset-x-2 bottom-20 top-14 z-40 flex min-h-0 flex-col overflow-hidden rounded-2xl bg-[#202124] shadow-xl md:static md:w-[min(360px,38vw)] md:shrink-0">
            <div className="flex justify-between p-4">
              <span>Trò chuyện</span>
              <button type="button" aria-label="Đóng trò chuyện" onClick={() => setChatOpen(false)}>✕</button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-neutral-98 p-3 text-neutral-900">{chatMessages.map(message => <div className="ml-auto rounded-xl bg-blue-600 p-2 text-white" key={message.id}>{message.text}</div>)}</div>
            <form
              className="flex gap-2 bg-white p-3 text-black"
              onSubmit={(event) => {
                event.preventDefault();
                if (draft.trim()) {
                  setChatMessages([...chatMessages, { id: nextMessageId.current++, text: draft.trim() }]);
                  setDraft('');
                }
              }}
            >
              <input className="min-w-0 flex-1 rounded-full border px-3" aria-label="Nhập tin nhắn" value={draft} onChange={event => setDraft(event.target.value)} />
              <button type="submit" className="rounded-full bg-blue-600 px-3 py-2 text-white">Gửi</button>
            </form>
          </aside>
        )}
      </main>
    </NextIntlClientProvider>
  );
}

const meta = { title: 'Meeting/Room preview', component: MeetingPreview, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof MeetingPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Preview: Story = {};
