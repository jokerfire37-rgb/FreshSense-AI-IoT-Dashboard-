import { useEffect, useState } from 'react';
import { createDefaultCalibrationSettings, type CalibrationSettings } from '../lib/calibration';
import { subscribeCalibrationSettings } from '../lib/firebase';

export function useCalibrationSettings() {
  const [settings, setSettings] = useState<CalibrationSettings>(() => createDefaultCalibrationSettings());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeCalibrationSettings(
    (nextSettings) => {
      setSettings(nextSettings);
      setLoading(false);
      setError(null);
    },
    (readError) => {
      setLoading(false);
      setError(readError.message);
    },
  ), []);

  return { settings, setSettings, loading, error };
}
