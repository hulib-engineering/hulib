import { render, screen } from '@testing-library/react';
import React from 'react';

import { ControlBar } from './ControlBar';

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
jest.mock('@phosphor-icons/react', () => ({
  VideoCamera: () => <span data-testid="camera-on" />,
  VideoCameraSlash: () => <span data-testid="camera-off" />,
  Microphone: () => <span data-testid="mic-on" />,
  MicrophoneSlash: () => <span data-testid="mic-off" />,
  PhoneSlash: () => null,
  Screencast: () => null,
  Heart: () => null,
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
