import { useEffect, useState } from 'react';
import type { AppSettings } from '../types';

const KEY = 'freshsense_settings';

export const DEFAULT_SETTINGS: AppSettings = {
  stabilizationSeconds: 8,
  minSamples: 5,
  sensitivity: 1,
  weights: { MQ2: 0.3, MQ3: 0.35, MQ4: 0.25, env: 0.1 },
  firebaseUrl: '',
};

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* noop */ }
  }, [settings]);

  return { settings, setSettings };
}
