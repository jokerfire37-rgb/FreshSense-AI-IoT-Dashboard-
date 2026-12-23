import { useCallback, useEffect, useState } from 'react';
import { subscribeHistory } from '../lib/firebase';
import type { ScanRecord } from '../types';

export function useHistory() {
  const [records, setRecords] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRecords([]);
    setError(null);
    setLoading(true);
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeHistory(
      (nextRecords) => {
      if (!active) return;
      setRecords(nextRecords);
      setError(null);
      setLoading(false);
      },
      (listenerError) => {
      if (!active) return;
      setRecords([]);
      setError(listenerError.message);
      setLoading(false);
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshKey]);

  return { records, loading, error, refresh };
}
