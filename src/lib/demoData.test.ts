import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_CONDITIONS, getDemoCondition } from './demoData.ts';

test('room-air baseline is not assigned a freshness score or timestamp', () => {
  const baseline = getDemoCondition('room-baseline').reading;
  assert.equal(baseline.freshness_status, 'NOT_TESTED');
  assert.equal(baseline.freshness_score, null);
  assert.equal(baseline.timestamp, null);
});

test('demonstration presets keep gas readings within raw ADC range', () => {
  for (const { reading } of DEMO_CONDITIONS) {
    for (const sensor of [reading.MQ2, reading.MQ3, reading.MQ4]) {
      assert.ok(sensor !== null && sensor >= 0 && sensor <= 4095);
    }
  }
});
