import { createContext, useContext } from 'react';
import type { AzanControllerState, AzanSettings } from '@/lib/azanTypes';

export interface AzanContextValue {
  settings: AzanSettings;
  updateSettings: (updater: (prev: AzanSettings) => AzanSettings) => void;
  state: AzanControllerState;
  silenceAzan: () => void;
  playTestAzan: () => Promise<void>;
  replayAzan: () => Promise<void>;
  unlockAudio: () => Promise<boolean>;
  setVolume: (volume: number) => void;
  isAudioCached: boolean;
  isCachingAudio: boolean;
  cacheCurrentAudio: () => Promise<boolean>;
}

export const AzanContext = createContext<AzanContextValue | null>(null);

export function useAzan(): AzanContextValue {
  const ctx = useContext(AzanContext);
  if (!ctx) throw new Error('useAzan must be used within AzanProvider');
  return ctx;
}
