import type { ScanRecord, SensorConnectionStatus, SensorReading, VegetableId } from '../types';

const EARLIEST_SENSOR_TIMESTAMP = Date.UTC(2000, 0, 1);
const VEGETABLE_IDS: VegetableId[] = ['tomato', 'potato', 'onion', 'beetroot', 'carrot', 'cabbage'];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function readTimestamp(value: unknown): number | null {
  let timestamp: number | null = null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    timestamp = value;
  } else if (typeof value === 'string' && value.trim()) {
    const numeric = Number(value);
    timestamp = Number.isFinite(numeric) ? numeric : Date.parse(value);
  }
  return timestamp !== null
    && timestamp >= EARLIEST_SENSOR_TIMESTAMP
    && Number.isFinite(new Date(timestamp).getTime())
    ? timestamp
    : null;
}

function isVegetableId(value: unknown): value is VegetableId {
  return VEGETABLE_IDS.some((candidate) => candidate === value);
}

function isScanRecord(value: unknown): value is ScanRecord {
  if (!isObject(value)) return false;
  return value.data_source === 'firebase'
    && typeof value.scan_id === 'string'
    && (value.vegetable_type === 'unknown' || isVegetableId(value.vegetable_type))
    && (value.vegetable_name === undefined || value.vegetable_name === null || typeof value.vegetable_name === 'string')
    && ['MQ2', 'MQ3', 'MQ4', 'temperature', 'humidity'].every((key) => value[key] === null || readNumber(value[key]) !== null)
    && ['MQ2', 'MQ3', 'MQ4', 'temperature', 'humidity'].some((key) => readNumber(value[key]) !== null)
    && (value.timestamp === null || readTimestamp(value.timestamp) !== null);
}

function parseEsp32History(key: string, value: unknown): ScanRecord | null {
  if (!isObject(value)) return null;
  const MQ2 = readNumber(value.MQ2);
  const MQ3 = readNumber(value.MQ3);
  const MQ4 = readNumber(value.MQ4);
  const temperature = readNumber(value.temperature);
  const humidity = readNumber(value.humidity);
  if ([MQ2, MQ3, MQ4, temperature, humidity].every((field) => field === null)) return null;

  const vegetable = value.vegetable_type ?? value.vegetable;
  const vegetableId = typeof vegetable === 'string' ? vegetable.trim().toLowerCase() : '';
  const vegetableType = isVegetableId(vegetableId) ? vegetableId : 'unknown';

  return {
    scan_id: key,
    data_source: 'firebase',
    vegetable_type: vegetableType,
    vegetable_name: typeof vegetable === 'string' ? vegetable : null,
    MQ2,
    MQ3,
    MQ4,
    temperature,
    humidity,
    freshness_score: null,
    classification: null,
    confidence: null,
    timestamp: readTimestamp(value.timestamp),
  };
}

export function parseLiveReading(value: unknown): SensorReading | null {
  if (!isObject(value)) return null;
  return {
    MQ2: readNumber(value.MQ2),
    MQ3: readNumber(value.MQ3),
    MQ4: readNumber(value.MQ4),
    temperature: readNumber(value.temperature),
    humidity: readNumber(value.humidity),
    timestamp: readTimestamp(value.timestamp),
    device_status: typeof value.device_status === 'string' || typeof value.device_status === 'boolean' || typeof value.device_status === 'number'
      ? value.device_status
      : undefined,
    vegetable: typeof value.vegetable === 'string' ? value.vegetable : null,
    freshness_score: null,
    freshness_status: null,
  };
}

export function parseHistory(value: unknown): ScanRecord[] {
  if (!isObject(value)) return [];
  const records = Object.entries(value).flatMap(([key, entry]) => {
    if (isScanRecord(entry)) return [{ ...entry, freshness_score: null, classification: null, confidence: null }];
    const parsed = parseEsp32History(key, entry);
    return parsed ? [parsed] : [];
  });
  records.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
  return records;
}

function deviceReportedStatus(status: SensorReading['device_status']): 'offline' | 'stale' | null {
  if (status === false || status === 0) return 'offline';
  if (typeof status !== 'string') return null;
  const normalized = status.trim().toLowerCase();
  if (['offline', 'disconnected', 'inactive'].includes(normalized)) return 'offline';
  if (normalized === 'stale') return 'stale';
  return null;
}

export function hasSensorValues(reading: SensorReading): boolean {
  return [reading.MQ2, reading.MQ3, reading.MQ4, reading.temperature, reading.humidity]
    .some((value) => typeof value === 'number' && Number.isFinite(value));
}

export function sensorConnectionStatus(
  reading: SensorReading,
  listenerConnected: boolean,
  error: string | null,
  now: number,
  staleAfterMs: number,
): SensorConnectionStatus {
  if (!listenerConnected && error) return 'error';
  if (!hasSensorValues(reading)) return 'waiting';
  if (!listenerConnected || deviceReportedStatus(reading.device_status) === 'offline') return 'offline';
  const age = reading.timestamp === null ? null : now - reading.timestamp;
  if (age === null || age > staleAfterMs || age < -60_000 || deviceReportedStatus(reading.device_status) === 'stale') {
    return 'stale';
  }
  return 'online';
}

export function explainFirebaseError(error: unknown, path: string, operation: 'read' | 'write' = 'read'): Error {
  const candidate = error as { code?: string; message?: string };
  const code = candidate?.code?.toLowerCase() ?? '';
  const message = candidate?.message ?? String(error);
  if (code.includes('permission-denied') || code.includes('permission_denied') || /permission_denied/i.test(message)) {
    return new Error(`Firebase ${operation} access denied for /${path}. Sign in with an authorized Firebase Authentication account and grant that identity ${operation} access in Realtime Database rules.`);
  }
  if (code.includes('operation-not-allowed')) {
    return new Error(`Firebase operation is not allowed at /${path}. Verify the Firebase Authentication provider and Realtime Database rules.`);
  }
  if (code.includes('network-request-failed') || /network|offline|unavailable/i.test(message)) {
    return new Error(`Unable to reach Firebase Realtime Database at /${path}. Check the network connection and database URL.`);
  }
  return new Error(`Firebase error at /${path}: ${message}`);
}
