import { useCallback, useMemo, useState } from 'react';
import { Layout } from './components/Layout';
import { useCalibrationSettings } from './hooks/useCalibrationSettings';
import { useHistory } from './hooks/useHistory';
import { useSensorData } from './hooks/useSensorData';
import { useSettings } from './hooks/useSettings';
import { assessCalibrationReading, isCompleteCalibration } from './lib/calibration';
import { getDemoCondition, type DemoConditionId } from './lib/demoData';
import { Analytics } from './pages/Analytics';
import { Dashboard } from './pages/Dashboard';
import { History } from './pages/History';
import { LiveDetection } from './pages/LiveDetection';
import { ScanDetail } from './pages/ScanDetail';
import { Settings } from './pages/Settings';
import type { CalibrationValues } from './lib/calibration';
import type { Classification, DataMode, PageId, ScanRecord, VegetableId } from './types';

export default function App() {
  const [page, setPage] = useState<PageId>('dashboard');
  const [selectedVeg, setSelectedVeg] = useState<VegetableId>('beetroot');
  const [dataMode, setDataMode] = useState<DataMode>('live');
  const [demoConditionId, setDemoConditionId] = useState<DemoConditionId>('room-baseline');
  const [detail, setDetail] = useState<ScanRecord | null>(null);

  const { reading, history, connected, error, status } = useSensorData();
  const { records, loading, error: historyError, refresh } = useHistory();
  const {
    settings: calibrationSettings, localNodes: localCalibrationNodes, saveNode: saveCalibrationNode, resetNode: resetCalibrationNode,
    loading: calibrationLoading, error: calibrationError,
  } = useCalibrationSettings();
  const { settings, setSettings } = useSettings();
  const websiteRecords = useMemo(() => records.map((record) => {
    const values: CalibrationValues = {
      MQ2: record.MQ2,
      MQ3: record.MQ3,
      MQ4: record.MQ4,
      temperature: record.temperature,
      humidity: record.humidity,
    };
    const isBeetroot = record.vegetable_type === 'beetroot' || record.vegetable_name?.trim().toLowerCase() === 'beetroot';
    const assessment = calibrationLoading || calibrationError ? null : assessCalibrationReading(values, calibrationSettings);
    const hasValidReadings = isCompleteCalibration(values);
    const classification: Classification | null = !isBeetroot || !hasValidReadings || !assessment ? null
      : assessment.verdict === 'NO_VEGETABLE_DETECTED' ? 'NO_VEGETABLE_DETECTED'
        : assessment.verdict === 'UNCERTAIN' ? 'INCONCLUSIVE'
          : assessment.verdict;
    return {
      ...record,
      classification,
      freshness_score: classification === 'FRESH' || classification === 'SPOILED' ? assessment?.freshnessScore ?? null : null,
      confidence: null,
    };
  }), [records, calibrationSettings, calibrationLoading, calibrationError]);

  const demoReading = getDemoCondition(demoConditionId).reading;
  const displayReading = dataMode === 'demo' ? demoReading : reading;
  const displayHistory = dataMode === 'demo' ? [] : history;
  const displayConnected = dataMode === 'demo' ? false : connected;
  const displayStatus = dataMode === 'demo' ? 'demo' : status;
  const displayError = dataMode === 'demo' ? null : error;

  const goLive = useCallback(() => setPage('live'), []);
  const viewDetail = useCallback((r: ScanRecord) => { setDetail(r); setPage('detail'); }, []);

  return (
    <Layout page={page} setPage={setPage} connected={connected} status={status} mode={dataMode}>
      {page === 'dashboard' && (
        <Dashboard records={websiteRecords} reading={displayReading} history={displayHistory} setPage={setPage}
          selectedVeg={selectedVeg} setSelectedVeg={setSelectedVeg} onStartScan={goLive}
          sensorStatus={displayStatus} sensorError={displayError}
          liveReading={reading} liveHistory={history} liveConnected={connected} liveStatus={status}
          calibrationSettings={calibrationSettings} calibrationLoading={calibrationLoading} calibrationError={calibrationError}
          mode={dataMode} onModeChange={setDataMode}
          demoConditionId={demoConditionId} onDemoConditionChange={setDemoConditionId} />
      )}
      {page === 'live' && (
        <LiveDetection reading={displayReading} history={displayHistory} connected={displayConnected}
          status={displayStatus} settings={settings} mode={dataMode} demoConditionId={demoConditionId}
          calibrationSettings={calibrationSettings} calibrationLoading={calibrationLoading} calibrationError={calibrationError} />
      )}
      {page === 'analytics' && <Analytics records={websiteRecords} mode={dataMode} demoConditionId={demoConditionId} />}
      {page === 'history' && (
        <History records={websiteRecords} loading={loading} error={historyError} onRefresh={refresh} onView={viewDetail} mode={dataMode} />
      )}
      {page === 'detail' && detail && <ScanDetail record={detail} onBack={() => setPage('history')} />}
      {page === 'settings' && (
        <Settings settings={settings} setSettings={setSettings} connected={connected} status={status} error={error}
          reading={reading} history={history} calibrationSettings={calibrationSettings}
          localCalibrationNodes={localCalibrationNodes} saveCalibrationNode={saveCalibrationNode} resetCalibrationNode={resetCalibrationNode}
          calibrationLoading={calibrationLoading} calibrationError={calibrationError} />
      )}
    </Layout>
  );
}
