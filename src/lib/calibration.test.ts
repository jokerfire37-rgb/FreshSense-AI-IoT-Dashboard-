import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assessCalibration,
  assessCalibrationReading,
  createDefaultCalibrationSettings,
  parseCalibrationSettings,
  validateCalibrationValues,
  validateDetectionConfiguration,
  type CalibrationSettings,
} from './calibration.ts';
import type { SensorSample } from '../types';

const calibratedSettings = (): CalibrationSettings => ({
  ...createDefaultCalibrationSettings(),
  room_air: { MQ2: 2332, MQ3: 2735, MQ4: 1455, temperature: 27, humidity: 72, calibratedAt: 1, source: 'manual' },
  fresh_vegetable: { MQ2: 850, MQ3: 620, MQ4: 780, temperature: 28, humidity: 65, calibratedAt: 1, source: 'manual' },
  spoiled_vegetable: { MQ2: 1450, MQ3: 1850, MQ4: 1350, temperature: 29, humidity: 78, calibratedAt: 1, source: 'manual' },
});

function samples(values: Omit<SensorSample, 't'>): SensorSample[] {
  return [1, 2, 3].map((t) => ({ ...values, t }));
}

test('room-air baseline returns no vegetable detected', () => {
  const settings = calibratedSettings();
  const result = assessCalibration(samples({
    MQ2: 2332, MQ3: 2735, MQ4: 1455, temperature: 27, humidity: 72, timestamp: 1,
  }), settings);
  assert.equal(result.verdict, 'NO_VEGETABLE_DETECTED');
  assert.match(result.reason, /room-air baseline/i);
});

test('assessment compares valid readings to saved fresh and spoiled profiles', () => {
  const settings = calibratedSettings();
  const fresh = assessCalibration(samples({
    MQ2: 850, MQ3: 620, MQ4: 780, temperature: 28, humidity: 65, timestamp: 1,
  }), settings);
  const spoiled = assessCalibration(samples({
    MQ2: 1450, MQ3: 1850, MQ4: 1350, temperature: 29, humidity: 78, timestamp: 1,
  }), settings);
  assert.equal(fresh.verdict, 'FRESH');
  assert.equal(fresh.freshnessScore, 100);
  assert.equal(spoiled.verdict, 'SPOILED');
  assert.equal(spoiled.freshnessScore, 0);
});

test('loads the three supplied profiles as initial examples', () => {
  const settings = parseCalibrationSettings(null);
  assert.deepEqual(
    [settings.room_air.MQ2, settings.room_air.MQ3, settings.room_air.MQ4, settings.room_air.temperature, settings.room_air.humidity],
    [2332, 2735, 1455, 27, 72],
  );
  assert.deepEqual(
    [settings.fresh_vegetable.MQ2, settings.fresh_vegetable.MQ3, settings.fresh_vegetable.MQ4, settings.fresh_vegetable.temperature, settings.fresh_vegetable.humidity],
    [850, 620, 780, 28, 65],
  );
  assert.deepEqual(
    [settings.spoiled_vegetable.MQ2, settings.spoiled_vegetable.MQ3, settings.spoiled_vegetable.MQ4, settings.spoiled_vegetable.temperature, settings.spoiled_vegetable.humidity],
    [1450, 1850, 1350, 29, 78],
  );
  assert.equal(settings.room_air.source, 'example');
  assert.equal(settings.fresh_vegetable.source, 'example');
  assert.equal(settings.spoiled_vegetable.source, 'example');
});

test('returns uncertain for ambiguous or out-of-reference readings', () => {
  const settings = calibratedSettings();
  const ambiguous = assessCalibrationReading({
    MQ2: 1150, MQ3: 1235, MQ4: 1065, temperature: 28.5, humidity: 71.5,
  }, settings);
  assert.equal(ambiguous.verdict, 'UNCERTAIN');
  assert.equal(ambiguous.freshnessScore, null);

  const outlier = assessCalibrationReading({
    MQ2: 4095, MQ3: 4095, MQ4: 4095, temperature: 80, humidity: 100,
  }, settings);
  assert.equal(outlier.verdict, 'UNCERTAIN');
  assert.match(outlier.reason, /too far/i);

  const incomplete = assessCalibrationReading({
    MQ2: 850, MQ3: null, MQ4: 780, temperature: 28, humidity: 65,
  }, settings);
  assert.equal(incomplete.verdict, 'UNCERTAIN');
  assert.equal(incomplete.readingsUsed, 0);
});

test('rejects invalid references and inconsistent detection counts', () => {
  assert.match(validateCalibrationValues({
    MQ2: 4096, MQ3: 1, MQ4: 1, temperature: 20, humidity: 50,
  }) ?? '', /MQ2.*between 0 and 4095/);

  const configuration = createDefaultCalibrationSettings().detection;
  assert.match(validateDetectionConfiguration({
    ...configuration, averagingCount: 3, minimumValidReadings: 4,
  }) ?? '', /Minimum valid readings/);
  assert.match(validateDetectionConfiguration({
    ...configuration, uncertainThreshold: Number.NaN,
  }) ?? '', /uncertain threshold/);
});
