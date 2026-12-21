export type PiPMode = 'idle' | 'native' | 'fallback';

export interface PiPState {
  mode: PiPMode;
  isActive: boolean;
  isNativeSupported: boolean;
  notice: string | null;
}
