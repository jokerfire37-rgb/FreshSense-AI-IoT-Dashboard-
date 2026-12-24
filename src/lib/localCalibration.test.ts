import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultCalibrationSettings } from './calibration';
import { parseCalibrationOverrides } from './localCalibration';

test('keeps only the calibration nodes saved in this browser', () => {
  const fresh = { ...createDefaultCalibrationSettings().fresh_vegetable, MQ2: 900, source: 'manual' };
  assert.deepEqual(parseCalibrationOverrides({ fresh_vegetable: fresh, unknown: 1 }), { fresh_vegetable: fresh });
});

test('ignores malformed saved calibration', () => {
  for (const value of [null, [], 'text', 3]) assert.deepEqual(parseCalibrationOverrides(value), {});
});
