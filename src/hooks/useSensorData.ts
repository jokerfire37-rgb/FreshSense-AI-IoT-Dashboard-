import { useEffect, useState } from 'react';
import { subscribeLiveReadings } from '../lib/firebase';
import { hasSensorValues, sensorConnectionStatus } from '../lib/sensorData';
import type { SensorReading, SensorSample } from '../types';

const MAX_POINTS = 60;
const STALE_AFTER_MS = 15_000;

const EMPTY_READING: SensorReading = {
  MQ2: null,
  MQ3: null,
  MQ4: null,
  temperature: null,
  humidity: null,
  timestamp: null,
  vegetable: null,
  freshness_score: null,
  freshness_status: null,
};

export function useSensorData() {
  const [reading, setReading] = useState<SensorReading>(EMPTY_READING);
  const [history, setHistory] = useState<SensorSample[]>([]);
  const [listenerConnected, setListenerConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const unsubscribe = subscribeLiveReadings(
      (r) => {
        setListenerConnected(true);
        setError(null);
        setReading(r ?? EMPTY_READING);
        if (r && r.timestamp !== null && hasSensorValues(r)) {
          const timestamp = r.timestamp;
          setHistory((samples) => {
            const sample = { ...r, t: timestamp };
            if (samples[samples.length - 1]?.t === timestamp) {
              return [...samples.slice(0, -1), sample];
            }
            return [...samples.slice(-(MAX_POINTS - 1)), sample];
          });
        }
      },
      (e) => {
        setError(e.message);
        setListenerConnected(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const status = sensorConnectionStatus(reading, listenerConnected, error, now, STALE_AFTER_MS);
  const connected = status === 'online';
  const stale = status === 'stale';

  return { reading, history, connected, error, waiting: status === 'waiting', status, stale };
}
