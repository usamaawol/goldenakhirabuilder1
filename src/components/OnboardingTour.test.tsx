import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OnboardingTour from './OnboardingTour';
import { ONBOARDING_STORAGE_KEY } from '@/lib/onboarding';

const requestPermissionMock = vi.fn().mockResolvedValue('granted');
const unlockAudioMock = vi.fn().mockResolvedValue(true);

vi.mock('@/contexts/langContext', () => ({
  useLang: () => ({ lang: 'en', dir: 'ltr', t: {} }),
}));

vi.mock('@/contexts/notificationContext', () => ({
  useNotifications: () => ({
    permission: 'default',
    supported: true,
    requestPermission: requestPermissionMock,
  }),
}));

vi.mock('@/contexts/azanContext', () => ({
  useAzan: () => ({
    settings: { audioUnlocked: false },
    unlockAudio: unlockAudioMock,
  }),
}));

function renderWithTargets() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <div>
        <button data-tour="search-btn" type="button">Search</button>
        <button data-tour="notifications-btn" type="button">Notifications</button>
        <OnboardingTour />
      </div>
    </MemoryRouter>,
  );
}

describe('OnboardingTour', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
    requestPermissionMock.mockClear();
    unlockAudioMock.mockClear();

    // JSDOM defaults getBoundingClientRect to 0x0; mock visible sizes for tour targets
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
      width: 44,
      height: 44,
      top: 20,
      left: 20,
      bottom: 64,
      right: 64,
      x: 20,
      y: 20,
      toJSON: () => ({}),
    }));
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows first-visit permissions dialog and closes on Skip', async () => {
    renderWithTargets();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.getByText('Welcome to Golden Ahkira')).toBeInTheDocument();
    expect(screen.getByText('Location Access')).toBeInTheDocument();
    expect(screen.getByText('Azan Notifications')).toBeInTheDocument();
    expect(screen.queryByText(/Makkah Azan/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Just this time' }));
    expect(screen.getByText('This time only')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.queryByText('Welcome to Golden Ahkira')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toContain('"completed":true');
  });

  it('runs spotlight tour with Next and closes on X', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: (pos: GeolocationPosition) => void) =>
          success({ coords: { latitude: 21.4, longitude: 39.8 } } as GeolocationPosition),
      },
    });

    renderWithTargets();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Allow & Start Tour/i }));
    });

    expect(requestPermissionMock).toHaveBeenCalledTimes(1);
    expect(unlockAudioMock).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Quick Search')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Azan & Prayer Notifications')).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close tour' }));
    expect(screen.queryByText('Azan & Prayer Notifications')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toContain('"completed":true');
  });
});
