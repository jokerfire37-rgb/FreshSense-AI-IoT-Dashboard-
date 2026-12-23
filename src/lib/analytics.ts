import type { ScanRecord } from '../types';

export type RangeKey = 'today' | '7d' | '30d' | 'custom';

export function filterByRange(records: ScanRecord[], range: RangeKey, customFrom?: string, customTo?: string): ScanRecord[] {
  const now = Date.now();
  if (range === 'today') {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    return records.filter((r) => r.timestamp !== null && r.timestamp >= start.getTime());
  }
  if (range === '7d') return records.filter((r) => r.timestamp !== null && now - r.timestamp <= 7 * 86400000);
  if (range === '30d') return records.filter((r) => r.timestamp !== null && now - r.timestamp <= 30 * 86400000);
  if (range === 'custom' && customFrom && customTo) {
    const from = new Date(customFrom).getTime();
    const to = new Date(customTo).getTime() + 86399999;
    return records.filter((r) => r.timestamp !== null && r.timestamp >= from && r.timestamp <= to);
  }
  return records;
}

export function trendData(records: ScanRecord[]) {
  return [...records]
    .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0))
    .map((r) => ({
      time: r.timestamp === null ? r.scan_id : new Date(r.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      score: r.freshness_score,
      MQ2: r.MQ2, MQ3: r.MQ3, MQ4: r.MQ4,
      temp: r.temperature, hum: r.humidity,
    }));
}

export function distribution(records: ScanRecord[]) {
  const fresh = records.filter((r) => r.classification === 'FRESH').length;
  const spoiled = records.filter((r) => r.classification === 'SPOILED').length;
  const noVegetable = records.filter((r) => r.classification === 'NO_VEGETABLE_DETECTED').length;
  const uncertain = records.filter((r) => r.classification === 'INCONCLUSIVE').length;
  return [
    { name: 'Fresh', value: fresh, color: '#16A36A' },
    { name: 'Spoiled', value: spoiled, color: '#E65353' },
    { name: 'No Vegetable Detected', value: noVegetable, color: '#6B7280' },
    { name: 'Uncertain', value: uncertain, color: '#E7A83E' },
  ];
}

export function vegetableComparison(records: ScanRecord[]) {
  const map = new Map<string, number[]>();
  records.forEach((r) => {
    if (r.freshness_score === null) return;
    const arr = map.get(r.vegetable_type) ?? [];
    arr.push(r.freshness_score);
    map.set(r.vegetable_type, arr);
  });
  return [...map.entries()].map(([veg, scores]) => ({
    vegetable: veg.charAt(0).toUpperCase() + veg.slice(1),
    avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    scans: scores.length,
  }));
}

export function exportCSV(records: ScanRecord[]) {
  const header = 'Scan ID,Vegetable,Date,Freshness Score,Classification,Confidence,MQ2,MQ3,MQ4,Temp,Humidity';
  const rows = records.map((r) =>
    [r.scan_id, r.vegetable_type, r.timestamp === null ? '' : new Date(r.timestamp).toISOString(), r.freshness_score ?? '', r.classification, r.confidence ?? '', r.MQ2, r.MQ3, r.MQ4, r.temperature, r.humidity].join(','),
  );
  const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'freshsense-history.csv';
  a.click();
  URL.revokeObjectURL(url);
}
