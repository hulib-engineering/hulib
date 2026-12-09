import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';

import { ControlBar } from './ControlBar';

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
jest.mock('@phosphor-icons/react', () => ({
  VideoCamera: () => <span data-testid="camera-on" />,
  VideoCameraSlash: () => <span data-testid="camera-off" />,
  Microphone: () => <span data-testid="mic-on" />,
  MicrophoneSlash: () => <span data-testid="mic-off" />,
  Phone: () => null,
  ArrowUp: () => null,
  Heart: () => null,
  Hand: () => null,
  Smiley: () => null,
  CameraRotate: () => null,
  ChatCircleText: () => null,
}));

const callbacks = {
  onToggleMic: jest.fn(),
  onToggleCamera: jest.fn(),
  onEndCall: jest.fn(),
  onShareScreen: jest.fn(),
  onReact: jest.fn(),
};

it('shows camera and microphone icons matching their current state', () => {
  const { rerender } = render(<ControlBar {...callbacks} isReady isMicOn isCameraOn isSharingScreen={false} />);

  expect(screen.getByTestId('camera-on')).toBeInTheDocument();
  expect(screen.getByTestId('mic-on')).toBeInTheDocument();

  rerender(<ControlBar {...callbacks} isReady isMicOn={false} isCameraOn={false} isSharingScreen={false} />);

  expect(screen.getByTestId('camera-off')).toBeInTheDocument();
  expect(screen.getByTestId('mic-off')).toBeInTheDocument();
});

it('sends a selected reaction and toggles the raised hand', () => {
  const toggleHand = jest.fn();
  render(<ControlBar {...callbacks} onToggleHand={toggleHand} isReady isMicOn isCameraOn isSharingScreen={false} />);

  fireEvent.click(screen.getByRole('button', { name: 'send_reaction' }));
  fireEvent.click(screen.getByRole('button', { name: '👍' }));

  expect(callbacks.onReact).toHaveBeenCalledWith('👍');
  expect(screen.queryByRole('button', { name: '👍' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'raise_hand' }));

  expect(toggleHand).toHaveBeenCalledTimes(1);
});
