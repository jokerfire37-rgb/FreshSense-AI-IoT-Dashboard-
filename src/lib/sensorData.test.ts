import assert from 'node:assert/strict';
import test from 'node:test';
import {
  explainFirebaseError,
  parseHistory,
  parseLiveReading,
  readTimestamp,
  sensorConnectionStatus,
} from './sensorData.ts';
import type { SensorReading } from '../types';

const liveReading: SensorReading = {
  MQ2: 850,
  MQ3: 620,
  MQ4: 780,
  temperature: 28.5,
  humidity: 65,
  timestamp: 1_790_000_000_000,
  device_status: 'ONLINE',
};

test('parses sensor fields and ignores firmware freshness results', () => {
  assert.deepEqual(parseLiveReading({
    MQ2: '850',
    temperature: 28.5,
    timestamp: 1_790_000_000_000,
    freshness_score: 85,
    freshness_status: 'FRESH',
    device_status: 'ONLINE',
  }), {
    MQ2: 850,
    MQ3: null,
    MQ4: null,
    temperature: 28.5,
    humidity: null,
    timestamp: 1_790_000_000_000,
    device_status: 'ONLINE',
    vegetable: null,
    freshness_score: null,
    freshness_status: null,
  });
});

test('keeps valid millisecond timestamps and rejects missing, malformed, and seconds timestamps', () => {
  assert.equal(readTimestamp(1_790_000_000_000), 1_790_000_000_000);
  assert.equal(readTimestamp('not-a-timestamp'), null);
  assert.equal(readTimestamp(''), null);
  assert.equal(readTimestamp(1_790_000_000), null);
  assert.equal(readTimestamp(Number.MAX_VALUE), null);
  assert.equal(readTimestamp(undefined), null);
});

test('reports online only with a fresh timestamp and a connected Firebase listener', () => {
  const now = 1_790_000_100_000;
  assert.equal(sensorConnectionStatus({ ...liveReading, timestamp: now }, true, null, now, 15_000), 'online');
  assert.equal(sensorConnectionStatus(liveReading, true, null, now, 15_000), 'stale');
  assert.equal(sensorConnectionStatus({ ...liveReading, timestamp: now, device_status: 'OFFLINE' }, true, null, now, 15_000), 'offline');
  assert.equal(sensorConnectionStatus({ ...liveReading, timestamp: null }, true, null, now, 15_000), 'stale');
  assert.equal(sensorConnectionStatus({ ...liveReading, MQ2: null, MQ3: null, MQ4: null, temperature: null, humidity: null }, true, null, now, 15_000), 'waiting');
  assert.equal(sensorConnectionStatus(liveReading, false, 'denied', now, 15_000), 'error');
});

test('parses partial Firebase history without firmware results or fabricated timestamps', () => {
  const records = parseHistory({
    '-older': { MQ2: 100, freshness_status: 'FRESH', timestamp: 1_700_000_000_000 },
    '-missing': { MQ3: 200, freshness_status: 'SPOILED' },
    '-newer': { MQ4: 300, freshness_status: 'POSSIBLY SPOILING', freshness_score: 45, timestamp: 1_710_000_000_000 },
    '-invalid': { MQ2: 'bad', timestamp: 'invalid' },
    '-status-only': { freshness_status: 'SPOILED', freshness_score: 0, timestamp: 1_720_000_000_000 },
  });

  assert.deepEqual(records.map((record) => record.scan_id), ['-newer', '-older', '-missing']);
  assert.equal(records[0].freshness_score, null);
  assert.equal(records[0].classification, null);
  assert.equal(records[1].freshness_score, null);
  assert.ok(records.every((record) => record.classification === null && record.freshness_score === null));
  assert.equal(records[1].MQ3, null);
  assert.equal(records[2].timestamp, null);
  assert.deepEqual(parseHistory(null), []);
  assert.deepEqual(parseHistory({}), []);
});

test('explains Firebase permission denial with the affected database path', () => {
  const error = explainFirebaseError(
    { code: 'PERMISSION_DENIED', message: 'permission_denied at /vegetable_monitor' },
    'vegetable_monitor',
  );
  assert.match(error.message, /access denied/i);
  assert.match(error.message, /\/vegetable_monitor/);
  assert.match(error.message, /Authentication/);
});

test('explains denied Firebase calibration writes separately from read failures', () => {
  const error = explainFirebaseError(
    { code: 'PERMISSION_DENIED', message: 'permission_denied at /vegetable_calibration' },
    'vegetable_calibration',
    'write',
  );
  assert.match(error.message, /write access denied/i);
  assert.match(error.message, /\/vegetable_calibration/);
});

test('does not report obsolete anonymous sign-in guidance for a denied database operation', () => {
  const error = explainFirebaseError(
    { code: 'operation-not-allowed', message: 'operation not allowed' },
    'vegetable_calibration',
  );
  assert.match(error.message, /\/vegetable_calibration/);
  assert.match(error.message, /Authentication provider and Realtime Database rules/);
  assert.doesNotMatch(error.message, /anonymous/i);
});
