import { Download, Eye, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card, StatusPill } from '../components/ui';
import { exportCSV } from '../lib/analytics';
import { CLASSIFICATION_META, VEGETABLES } from '../lib/profiles';
import type { DataMode, ScanRecord } from '../types';

const PAGE_SIZE = 8;

export function History({ records, loading, error, onRefresh, onView, mode = 'live' }: {
  records: ScanRecord[]; loading: boolean; error: string | null; onRefresh: () => void; onView: (r: ScanRecord) => void;
  mode?: DataMode;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => records.filter((r) => {
    const q = query.toLowerCase();
    const matchQ = !q || r.scan_id.toLowerCase().includes(q) || r.vegetable_type.includes(q) || r.vegetable_name?.toLowerCase().includes(q) === true;
    const matchF = filter === 'ALL' || r.classification === filter;
    return matchQ && matchF;
  }), [records, query, filter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#123C2D] sm:text-3xl">Detection History</h1>
          <p className="mt-1 text-sm text-gray-500">
            {mode === 'demo'
              ? 'Showing actual ESP32 records from Firebase; demonstration presets are not saved to history.'
              : 'Every completed scan, synced with Firebase Realtime Database.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={onRefresh} className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#123C2D] ring-1 ring-black/10 hover:bg-emerald-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button onClick={() => exportCSV(filtered)} className="flex items-center gap-1.5 rounded-full bg-[#123C2D] px-4 py-2.5 text-xs font-bold text-white shadow-lg hover:bg-[#1B6B4A]">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} placeholder="Search by Scan ID or vegetable…"
              className="w-full rounded-full bg-gray-50 py-2.5 pl-10 pr-4 text-sm font-semibold text-gray-700 outline-none ring-1 ring-gray-100 focus:ring-emerald-300" />
          </div>
          <div className="flex gap-1.5">
            {['ALL', 'FRESH', 'SPOILED', 'NO_VEGETABLE_DETECTED', 'INCONCLUSIVE'].map((f) => (
              <button key={f} onClick={() => { setFilter(f); setPage(0); }}
                className={`rounded-full px-3.5 py-2 text-[11px] font-bold transition ${filter === f ? 'bg-[#123C2D] text-white' : 'bg-gray-50 text-gray-500 ring-1 ring-gray-100 hover:bg-emerald-50'}`}>
                {f === 'ALL' ? 'All' : CLASSIFICATION_META[f].label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-2xl bg-gray-100" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-14 text-center">
            <p className="text-lg font-extrabold text-[#123C2D]">No scans found</p>
            <p className="mt-1 text-sm text-gray-400">{error ? 'Unable to load Firebase history. Check the connection and database access.' : 'ESP32 history records will appear here automatically.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                  <th className="px-5 py-4">Scan ID</th>
                  <th className="px-5 py-4">Vegetable</th>
                  <th className="px-5 py-4">Date & Time</th>
                  <th className="px-5 py-4">Freshness</th>
                  <th className="px-5 py-4">Result</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((r) => {
                  const veg = VEGETABLES.find((v) => v.id === r.vegetable_type);
                  const meta = r.classification ? CLASSIFICATION_META[r.classification] : null;
                  return (
                    <tr key={r.scan_id} className="border-b border-gray-50 transition hover:bg-emerald-50/40">
                      <td className="px-5 py-4 font-mono text-xs font-bold text-[#123C2D]">{r.scan_id}</td>
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-2 font-bold text-gray-700">
                          {veg && <span className="text-lg">{veg.emoji}</span>} {veg?.name ?? r.vegetable_name ?? (r.vegetable_type === 'unknown' ? 'Unavailable' : r.vegetable_type)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-gray-500">{r.timestamp === null ? 'Timestamp unavailable' : new Date(r.timestamp).toLocaleString('en-GB')}</td>
                      <td className="px-5 py-4">
                        {r.freshness_score === null ? (
                          <span className="text-xs font-semibold text-gray-400">—</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-100">
                              <div className="h-full rounded-full" style={{ width: `${r.freshness_score}%`, background: meta?.color ?? '#16A36A' }} />
                            </div>
                            <b className="text-xs" style={{ color: meta?.color ?? '#16A36A' }}>{r.freshness_score}%</b>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {meta
                          ? <StatusPill label={meta.label} color={meta.color} bg={meta.bg} text={meta.text} border={meta.border} />
                          : <span className="text-xs font-semibold text-gray-400">Unavailable</span>}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button onClick={() => onView(r)} className="inline-flex items-center gap-1.5 rounded-full bg-[#123C2D] px-4 py-2 text-[11px] font-bold text-white transition hover:bg-[#1B6B4A]">
                          <Eye className="h-3.5 w-3.5" /> View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > 0 && (
          <div className="flex items-center justify-between px-5 py-4">
            <p className="text-xs font-semibold text-gray-400">{filtered.length} results · page {page + 1} of {pages}</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-full bg-gray-50 px-4 py-2 text-xs font-bold text-gray-600 ring-1 ring-gray-100 disabled:opacity-40">Previous</button>
              <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="rounded-full bg-gray-50 px-4 py-2 text-xs font-bold text-gray-600 ring-1 ring-gray-100 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
