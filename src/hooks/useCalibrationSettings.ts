import { useCallback, useEffect, useMemo, useState } from 'react';
import { createDefaultCalibrationSettings, type CalibrationSettings } from '../lib/calibration';
import { subscribeCalibrationSettings } from '../lib/firebase';
import { loadCalibrationOverrides, storeCalibrationOverrides, type CalibrationOverrides } from '../lib/localCalibration';

export type SaveCalibrationNode = <K extends keyof CalibrationSettings>(node: K, value: CalibrationSettings[K]) => void;
export type ResetCalibrationNode = <K extends keyof CalibrationSettings>(node: K) => CalibrationSettings[K];

/** Shared references come from Firebase (read-only); edits are kept in this browser and take precedence. */
export function useCalibrationSettings() {
  const [shared, setShared] = useState<CalibrationSettings>(() => createDefaultCalibrationSettings());
  const [overrides, setOverrides] = useState<CalibrationOverrides>(loadCalibrationOverrides);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeCalibrationSettings(
    (nextSettings) => {
      setShared(nextSettings);
      setLoading(false);
      setError(null);
    },
    (readError) => {
      setLoading(false);
      setError(readError.message);
    },
  ), []);

  const settings = useMemo<CalibrationSettings>(() => ({ ...shared, ...overrides }), [shared, overrides]);
  const localNodes = useMemo(() => Object.keys(overrides) as (keyof CalibrationSettings)[], [overrides]);

  const saveNode = useCallback<SaveCalibrationNode>((node, value) => {
    const next = { ...overrides, [node]: value };
    storeCalibrationOverrides(next);
    setOverrides(next);
  }, [overrides]);

  const resetNode = useCallback<ResetCalibrationNode>((node) => {
    const next = { ...overrides };
    delete next[node];
    storeCalibrationOverrides(next);
    setOverrides(next);
    return shared[node];
  }, [overrides, shared]);

  return { settings, localNodes, saveNode, resetNode, loading, error };
}
