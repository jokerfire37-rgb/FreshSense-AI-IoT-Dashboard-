import type { SensorReading, SensorSample } from '../types';

export type CalibrationProfileId = 'room_air' | 'fresh_vegetable' | 'spoiled_vegetable';
export type CalibrationField = 'MQ2' | 'MQ3' | 'MQ4' | 'temperature' | 'humidity';
export type CalibrationVerdict = 'FRESH' | 'SPOILED' | 'NO_VEGETABLE_DETECTED' | 'UNCERTAIN';

export interface CalibrationValues {
  MQ2: number | null;
  MQ3: number | null;
  MQ4: number | null;
  temperature: number | null;
  humidity: number | null;
}

export interface CalibrationReference extends CalibrationValues {
  calibratedAt: number | null;
  source: 'example' | 'manual' | 'capture' | null;
}

export interface DetectionConfiguration {
  sensitivity: number;
  averagingCount: number;
  minimumValidReadings: number;
  uncertainThreshold: number;
  captureSeconds: number;
  savedAt: number | null;
}

export interface CalibrationSettings {
  room_air: CalibrationReference;
  fresh_vegetable: CalibrationReference;
  spoiled_vegetable: CalibrationReference;
  detection: DetectionConfiguration;
}

export interface CalibrationAssessment {
  verdict: CalibrationVerdict;
  freshnessScore: number | null;
  readingsUsed: number;
  reason: string;
  averaged: CalibrationValues | null;
}

export const CALIBRATION_FIELDS: { key: CalibrationField; label: string; unit: string; min: number; max: number; step: number }[] = [
  { key: 'MQ2', label: 'MQ2 · RAW ADC (0–4095, not ppm)', unit: 'ADC', min: 0, max: 4095, step: 0.1 },
  { key: 'MQ3', label: 'MQ3 · RAW ADC (0–4095, not ppm)', unit: 'ADC', min: 0, max: 4095, step: 0.1 },
  { key: 'MQ4', label: 'MQ4 · RAW ADC (0–4095, not ppm)', unit: 'ADC', min: 0, max: 4095, step: 0.1 },
  { key: 'temperature', label: 'Temperature', unit: '°C', min: 0, max: 80, step: 0.1 },
  { key: 'humidity', label: 'Humidity', unit: '%', min: 0, max: 100, step: 0.1 },
];

export function createDefaultCalibrationSettings(): CalibrationSettings {
  return {
    room_air: {
      MQ2: 2332,
      MQ3: 2735,
      MQ4: 1455,
      temperature: 27,
      humidity: 72,
      calibratedAt: null,
      source: 'example',
    },
    fresh_vegetable: {
      MQ2: 850,
      MQ3: 620,
      MQ4: 780,
      temperature: 28,
      humidity: 65,
      calibratedAt: null,
      source: 'example',
    },
    spoiled_vegetable: {
      MQ2: 1450,
      MQ3: 1850,
      MQ4: 1350,
      temperature: 29,
      humidity: 78,
      calibratedAt: null,
      source: 'example',
    },
    detection: {
      sensitivity: 1,
      averagingCount: 5,
      minimumValidReadings: 3,
      uncertainThreshold: 0.15,
      captureSeconds: 30,
      savedAt: null,
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validNumber(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : null;
}

function readSavedAt(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function parseReference(value: unknown): CalibrationReference {
  if (!isObject(value)) {
    return { MQ2: null, MQ3: null, MQ4: null, temperature: null, humidity: null, calibratedAt: null, source: null };
  }
  return {
    MQ2: validNumber(value.MQ2, 0, 4095),
    MQ3: validNumber(value.MQ3, 0, 4095),
    MQ4: validNumber(value.MQ4, 0, 4095),
    temperature: validNumber(value.temperature, 0, 80),
    humidity: validNumber(value.humidity, 0, 100),
    calibratedAt: readSavedAt(value.calibratedAt),
    source: value.source === 'example' || value.source === 'manual' || value.source === 'capture' ? value.source : null,
  };
}

export function parseCalibrationSettings(value: unknown): CalibrationSettings {
  const defaults = createDefaultCalibrationSettings();
  if (!isObject(value)) return defaults;

  const detection = isObject(value.detection) ? value.detection : {};
  return {
    room_air: value.room_air === undefined ? defaults.room_air : parseReference(value.room_air),
    fresh_vegetable: value.fresh_vegetable === undefined ? defaults.fresh_vegetable : parseReference(value.fresh_vegetable),
    spoiled_vegetable: value.spoiled_vegetable === undefined ? defaults.spoiled_vegetable : parseReference(value.spoiled_vegetable),
    detection: {
      sensitivity: validNumber(detection.sensitivity, 0.5, 2) ?? defaults.detection.sensitivity,
      averagingCount: validNumber(detection.averagingCount, 1, 100) ?? defaults.detection.averagingCount,
      minimumValidReadings: validNumber(detection.minimumValidReadings, 1, 100) ?? defaults.detection.minimumValidReadings,
      uncertainThreshold: validNumber(detection.uncertainThreshold, 0.01, 1) ?? defaults.detection.uncertainThreshold,
      captureSeconds: [30, 45, 60].includes(Number(detection.captureSeconds)) ? Number(detection.captureSeconds) : defaults.detection.captureSeconds,
      savedAt: readSavedAt(detection.savedAt),
    },
  };
}

export function isCompleteCalibration(reference: CalibrationValues): boolean {
  return CALIBRATION_FIELDS.every(({ key }) => reference[key] !== null && Number.isFinite(reference[key]));
}

export function validateCalibrationValues(values: CalibrationValues): string | null {
  for (const field of CALIBRATION_FIELDS) {
    const value = values[field.key];
    if (value === null || !Number.isFinite(value)) return `${field.label} is required.`;
    if (value < field.min || value > field.max) return `${field.label} must be between ${field.min} and ${field.max}.`;
  }
  return null;
}

export function validateDetectionConfiguration(configuration: DetectionConfiguration): string | null {
  if (!Number.isFinite(configuration.sensitivity)) return 'Sensitivity must be a valid number.';
  if (configuration.sensitivity < 0.5 || configuration.sensitivity > 2) return 'Sensitivity must be between 0.5 and 2.';
  if (!Number.isInteger(configuration.averagingCount) || configuration.averagingCount < 1 || configuration.averagingCount > 100) {
    return 'Readings used for averaging must be a whole number from 1 to 100.';
  }
  if (!Number.isInteger(configuration.minimumValidReadings)
    || configuration.minimumValidReadings < 1
    || configuration.minimumValidReadings > configuration.averagingCount) {
    return 'Minimum valid readings must be between 1 and the averaging count.';
  }
  if (!Number.isFinite(configuration.uncertainThreshold)
    || configuration.uncertainThreshold < 0.01
    || configuration.uncertainThreshold > 1) {
    return 'The uncertain threshold must be between 0.01 and 1.';
  }
  if (!Number.isInteger(configuration.captureSeconds) || ![30, 45, 60].includes(configuration.captureSeconds)) {
    return 'Capture window must be 30, 45, or 60 seconds.';
  }
  return null;
}

function valuesFromReading(reading: SensorReading): CalibrationValues | null {
  const values: CalibrationValues = {
    MQ2: reading.MQ2,
    MQ3: reading.MQ3,
    MQ4: reading.MQ4,
    temperature: reading.temperature,
    humidity: reading.humidity,
  };
  return isCompleteCalibration(values) && !validateCalibrationValues(values) ? values : null;
}

export function averageReadings(readings: readonly SensorReading[]): CalibrationValues | null {
  const values = readings.map(valuesFromReading).filter((reading): reading is CalibrationValues => reading !== null);
  if (values.length === 0) return null;

  return CALIBRATION_FIELDS.reduce((average, { key }) => ({
    ...average,
    [key]: values.reduce((sum, reading) => sum + reading[key]!, 0) / values.length,
  }), {
    MQ2: 0,
    MQ3: 0,
    MQ4: 0,
    temperature: 0,
    humidity: 0,
  });
}

const FEATURE_WEIGHTS: Record<CalibrationField, number> = {
  MQ2: 0.3,
  MQ3: 0.3,
  MQ4: 0.3,
  temperature: 0.05,
  humidity: 0.05,
};
const MAX_REFERENCE_DISTANCE = 1.25;

function distanceTo(values: CalibrationValues, reference: CalibrationReference, scales: Record<CalibrationField, number>): number {
  return CALIBRATION_FIELDS.reduce((distance, { key }) => (
    distance + FEATURE_WEIGHTS[key] * Math.abs(values[key]! - reference[key]!) / scales[key]
  ), 0);
}

function hasCompleteReferences(settings: CalibrationSettings): boolean {
  return [settings.room_air, settings.fresh_vegetable, settings.spoiled_vegetable]
    .every(isCompleteCalibration);
}

function classifyValues(values: CalibrationValues, settings: CalibrationSettings, readingsUsed: number): CalibrationAssessment {
  if (!hasCompleteReferences(settings)) {
    return { verdict: 'UNCERTAIN', freshnessScore: null, readingsUsed, reason: 'One or more reference profiles are incomplete.', averaged: values };
  }

  const scales = CALIBRATION_FIELDS.reduce((result, { key }) => {
    result[key] = Math.max(
      Math.abs(settings.fresh_vegetable[key]! - settings.spoiled_vegetable[key]!),
      Math.abs(settings.fresh_vegetable[key]! - settings.room_air[key]!),
      Math.abs(settings.spoiled_vegetable[key]! - settings.room_air[key]!),
      1,
    );
    return result;
  }, {} as Record<CalibrationField, number>);
  const freshDistance = distanceTo(values, settings.fresh_vegetable, scales);
  const spoiledDistance = distanceTo(values, settings.spoiled_vegetable, scales);
  const roomDistance = distanceTo(values, settings.room_air, scales);
  const threshold = settings.detection.uncertainThreshold / settings.detection.sensitivity;

  if (Math.min(freshDistance, spoiledDistance, roomDistance) > MAX_REFERENCE_DISTANCE) {
    return { verdict: 'UNCERTAIN', freshnessScore: null, readingsUsed, reason: 'Readings are too far from all reference profiles.', averaged: values };
  }
  if (roomDistance <= threshold || roomDistance <= Math.min(freshDistance, spoiledDistance)) {
    return { verdict: 'NO_VEGETABLE_DETECTED', freshnessScore: null, readingsUsed, reason: 'Readings are closest to the room-air baseline.', averaged: values };
  }
  if (Math.abs(freshDistance - spoiledDistance) <= threshold) {
    return { verdict: 'UNCERTAIN', freshnessScore: null, readingsUsed, reason: 'Fresh and spoiled references are too close to distinguish.', averaged: values };
  }

  const freshnessScore = Math.round(100 * spoiledDistance / (freshDistance + spoiledDistance));
  return freshDistance < spoiledDistance
    ? { verdict: 'FRESH', freshnessScore, readingsUsed, reason: 'Live readings are closer to the fresh beetroot reference.', averaged: values }
    : { verdict: 'SPOILED', freshnessScore, readingsUsed, reason: 'Live readings are closer to the spoiled beetroot reference.', averaged: values };
}

export function assessCalibrationReading(values: CalibrationValues, settings: CalibrationSettings): CalibrationAssessment {
  const validation = validateCalibrationValues(values);
  if (validation) {
    return { verdict: 'UNCERTAIN', freshnessScore: null, readingsUsed: 0, reason: `Live readings are invalid: ${validation}`, averaged: null };
  }
  return classifyValues(values, settings, 1);
}

export function assessCalibration(
  history: readonly SensorSample[],
  settings: CalibrationSettings,
): CalibrationAssessment {
  const validHistory = history.filter((sample) => valuesFromReading(sample) !== null);
  const selected = validHistory.slice(-settings.detection.averagingCount);
  if (selected.length < settings.detection.minimumValidReadings) {
    return {
      verdict: 'UNCERTAIN',
      freshnessScore: null,
      readingsUsed: selected.length,
      reason: `Need ${settings.detection.minimumValidReadings} valid live readings; ${selected.length} available.`,
      averaged: null,
    };
  }

  const averaged = averageReadings(selected);
  if (!averaged) {
    return { verdict: 'UNCERTAIN', freshnessScore: null, readingsUsed: selected.length, reason: 'Live readings are incomplete or invalid.', averaged: null };
  }
  return { ...classifyValues(averaged, settings, selected.length), readingsUsed: selected.length };
}
