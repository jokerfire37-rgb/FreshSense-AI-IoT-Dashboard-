import { parseCalibrationSettings, type CalibrationSettings } from './calibration';

const KEY = 'freshsense_calibration';
const NODES: (keyof CalibrationSettings)[] = ['room_air', 'fresh_vegetable', 'spoiled_vegetable', 'detection'];

export type CalibrationOverrides = Partial<CalibrationSettings>;

/** Keeps only the nodes that were actually saved, validated like the Firebase ones. */
export function parseCalibrationOverrides(value: unknown): CalibrationOverrides {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const parsed = parseCalibrationSettings(value);
  return Object.fromEntries(NODES.filter((node) => node in value).map((node) => [node, parsed[node]]));
}

export function loadCalibrationOverrides(): CalibrationOverrides {
  try {
    return parseCalibrationOverrides(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function storeCalibrationOverrides(overrides: CalibrationOverrides): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(overrides));
  } catch {
    throw new Error('This browser is blocking local storage, so the calibration could not be saved.');
  }
}
